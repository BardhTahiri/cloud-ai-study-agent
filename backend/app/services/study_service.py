from __future__ import annotations

from typing import cast, Literal
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.app.core.config import settings
from backend.app.db.models import CourseRecord, StudyTaskRecord
from backend.app.db.session import SessionLocal
from backend.app.models.entities import TaskStatus, utc_now
from backend.app.schemas.study import CourseCreate, StudyTaskCreate
from backend.app.services import asset_service
from backend.app.services.cloud_agent_client import CloudAgentError, CloudAgentJob, build_cloud_agent_client
from worker.app.agents.study_agent import StudyInput, generate_study_package
from uuid import uuid4


def create_course(db: Session, payload: CourseCreate, owner_id: str | None = None):
    course = CourseRecord(
        id=str(uuid4()),
        owner_id=owner_id,
        name=payload.name,
        description=payload.description,
        created_at=utc_now(),
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return course


def list_courses(db: Session, owner_id: str | None = None):
    return db.execute(select(CourseRecord).where(CourseRecord.owner_id == owner_id).order_by(CourseRecord.created_at)).scalars().all()


def list_tasks(db: Session, owner_id: str | None = None):
    tasks = db.execute(select(StudyTaskRecord).where(StudyTaskRecord.owner_id == owner_id).order_by(StudyTaskRecord.created_at.desc())).scalars().all()
    _sync_active_cloud_tasks(db, list(tasks))
    return tasks


def get_task(db: Session, task_id: str, owner_id: str | None = None):
    task = db.get(StudyTaskRecord, task_id)
    if task is None or task.owner_id != owner_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    _sync_active_cloud_tasks(db, [task])
    return task


def delete_task(db: Session, task_id: str, owner_id: str | None = None) -> None:
    task = db.get(StudyTaskRecord, task_id)
    if task is None or task.owner_id != owner_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    asset_service.delete_task_assets(db, task_id)
    db.delete(task)
    db.commit()


def create_study_task(db: Session, payload: StudyTaskCreate, owner_id: str | None = None, *, commit: bool = True) -> StudyTaskRecord:
    course = db.get(CourseRecord, payload.course_id) if payload.course_id else None
    if payload.course_id and (course is None or course.owner_id != owner_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    task = StudyTaskRecord(
        id=str(uuid4()),
        owner_id=owner_id,
        title=payload.title,
        course_id=payload.course_id,
        prompt=payload.prompt,
        provider=payload.provider,
        output_language=payload.output_language,
        summary_point_count=payload.summary_point_count,
        quiz_question_count=payload.quiz_question_count,
        study_day_count=payload.study_day_count,
        requested_image_count=payload.requested_image_count,
        source_type=payload.source_type,
        source_name=payload.source_name,
        material_text=payload.material_text,
        status=TaskStatus.pending.value,
        progress=0,
        created_at=utc_now(),
        updated_at=utc_now(),
    )
    db.add(task)
    if commit:
        db.commit()
        db.refresh(task)
    return task


def run_study_task(task_id: str) -> None:
    with SessionLocal() as db:
        task = db.get(StudyTaskRecord, task_id)
        if task is None:
            return

        _mark_processing(task)
        db.commit()
        study_input = build_study_input(db, task)

    result: dict | None = None
    error: str | None = None
    try:
        result = generate_study_package(
            study_input
        ).to_dict()
    except Exception as exc:
        error = str(exc)

    with SessionLocal() as db:
        task = db.get(StudyTaskRecord, task_id)
        if task is None:
            return
        if error:
            _mark_failed(task, error)
        else:
            _mark_completed(task, result or {})
        db.commit()


def mark_dispatch_failed(task_id: str) -> None:
    with SessionLocal() as db:
        task = db.get(StudyTaskRecord, task_id)
        if task is None:
            return
        _mark_failed(task, "The cloud agent is unavailable.")
        db.commit()


def _sync_active_cloud_tasks(db: Session, tasks: list[StudyTaskRecord]) -> None:
    orphaned_tasks = [
        task
        for task in tasks
        if settings.task_queue_mode == "cloud"
        and not task.agent_job_id
        and task.status == TaskStatus.pending.value
        and task.progress == 0
    ]
    active_tasks = [
        task
        for task in tasks
        if task.agent_job_id and task.status in {TaskStatus.pending.value, TaskStatus.processing.value}
    ]
    if not orphaned_tasks and not active_tasks:
        return

    try:
        client = build_cloud_agent_client()
    except CloudAgentError as exc:
        for task in orphaned_tasks:
            _mark_failed(task, f"The cloud task could not be recovered: {exc}")
        if orphaned_tasks:
            db.commit()
        return

    changed = False
    for task in orphaned_tasks:
        try:
            task.agent_job_id = client.submit(
                build_study_input(db, task)
            )
            task.progress = 5
            task.updated_at = utc_now()
        except CloudAgentError as exc:
            _mark_failed(task, f"The cloud task could not be recovered: {exc}")
        changed = True

    active_tasks = [
        task
        for task in tasks
        if task.agent_job_id and task.status in {TaskStatus.pending.value, TaskStatus.processing.value}
    ]
    for task in active_tasks:
        try:
            job = client.get_job(task.agent_job_id or "")
        except CloudAgentError:
            continue
        _apply_cloud_job(task, job)
        changed = True

    if changed:
        db.commit()
        for task in active_tasks:
            db.refresh(task)


def _apply_cloud_job(task: StudyTaskRecord, job: CloudAgentJob) -> None:
    if job.status == "completed":
        if job.result is None:
            _mark_failed(task, "The cloud agent completed without a study package.")
        else:
            _mark_completed(task, job.result)
        return

    if job.status == "failed":
        _mark_failed(task, job.error or "The cloud agent job failed.")
        return

    task.status = job.status
    task.progress = max(task.progress, job.progress)
    task.updated_at = utc_now()


def build_study_input(db: Session, task: StudyTaskRecord) -> StudyInput:
    return StudyInput(
        title=task.title,
        prompt=task.prompt,
        provider=cast(Literal["offline","free","codex"] | None,task.provider),
        output_language=cast(Literal["en","sq"],task.output_language),
        summary_point_count=task.summary_point_count,
        quiz_question_count=task.quiz_question_count,
        study_day_count=task.study_day_count,
        requested_image_count=task.requested_image_count,
        source_images=asset_service.list_source_images(db, task.id),
        material_text=task.material_text,
    )


def _mark_processing(task: StudyTaskRecord) -> None:
    task.status = TaskStatus.processing.value
    task.progress = 35
    task.updated_at = utc_now()


def _mark_completed(task: StudyTaskRecord, result: dict) -> None:
    task.status = TaskStatus.completed.value
    task.progress = 100
    task.result = result
    task.error = None
    task.updated_at = utc_now()


def _mark_failed(task: StudyTaskRecord, error: str) -> None:
    task.status = TaskStatus.failed.value
    task.progress = 100
    task.error = error
    task.updated_at = utc_now()
