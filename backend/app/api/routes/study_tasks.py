from datetime import timedelta
from sqlalchemy import select, func
from backend.app.models.entities import utc_now
from backend.app.core.config import settings
from backend.app.db.models import StudyTaskRecord
from typing import Literal

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import ValidationError
from sqlalchemy.orm import Session

from backend.app.api.routes.auth import get_current_user
from backend.app.db.models import UserRecord
from backend.app.db.session import get_db
from backend.app.schemas.study import StudyTaskCreate, StudyTaskResponse
from backend.app.services import asset_service, study_service
from backend.app.services.file_service import extract_material_from_upload, parse_requested_image_count
from backend.app.services.task_dispatcher import dispatch_study_task

router = APIRouter(prefix="/study-tasks", tags=["study tasks"])


@router.get("", response_model=list[StudyTaskResponse])
def list_tasks(user: UserRecord = Depends(get_current_user), db: Session = Depends(get_db)) -> list:
    return study_service.list_tasks(db, owner_id=user.id)


@router.get("/{task_id}", response_model=StudyTaskResponse)
def get_task(task_id: str, user: UserRecord = Depends(get_current_user), db: Session = Depends(get_db)):
    return study_service.get_task(db, task_id, owner_id=user.id)


@router.get("/{task_id}/assets/{asset_id}", response_class=FileResponse)
def get_task_asset(task_id: str, asset_id: str, user: UserRecord = Depends(get_current_user), db: Session = Depends(get_db)) -> FileResponse:
    study_service.get_task(db, task_id, owner_id=user.id)
    asset, path = asset_service.get_asset(db, task_id, asset_id)
    return FileResponse(
        path,
        media_type=asset.media_type,
        headers={"Cache-Control": "private, no-store"},
    )


@router.delete("/{task_id}", status_code=204)
def delete_task(task_id: str, user: UserRecord = Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    study_service.delete_task(db, task_id, owner_id=user.id)


def generation_budget(user: UserRecord = Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    if user.id is None:
        return
    db.scalar(select(UserRecord).where(UserRecord.id==user.id).with_for_update())
    query = select(func.count()).select_from(StudyTaskRecord).where(StudyTaskRecord.owner_id==user.id)
    if (db.scalar(query.where(StudyTaskRecord.status.in_(["pending","processing"]))) or 0) >= 3 or (
        db.scalar(query.where(StudyTaskRecord.created_at>=utc_now()-timedelta(hours=1))) or 0) >= 20:
        raise HTTPException(429,"Study package limit reached. Please try later.",headers={"Retry-After":"60"})


@router.post("", response_model=StudyTaskResponse, status_code=202, dependencies=[Depends(generation_budget)], responses={429: {"description":"Generation budget reached"}})
def create_task(
    payload: StudyTaskCreate,
    background_tasks: BackgroundTasks,
    user: UserRecord = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if settings.app_env == "production" and payload.provider not in {"free","offline"}:
        raise HTTPException(422, "Select a supported study mode.")
    task = study_service.create_study_task(db, payload, owner_id=user.id)
    dispatch_study_task(task, background_tasks, db)
    return task


@router.post("/upload", response_model=StudyTaskResponse, status_code=202, dependencies=[Depends(generation_budget)], responses={429: {"description":"Generation budget reached"}})
async def create_task_from_upload(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    title: str = Form(...),
    prompt: str = Form(default=""),
    provider: Literal["free", "codex", "offline"] | None = Form(default=None),
    output_language: Literal["en","sq"] = Form(default="en"),
    summary_point_count: int = Form(default=5),
    quiz_question_count: int = Form(default=6),
    study_day_count: int = Form(default=5),
    course_id: str | None = Form(default=None),
    user: UserRecord = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    is_pdf = (file.filename or "").lower().endswith(".pdf")
    requested_image_count = parse_requested_image_count(prompt) if is_pdf else 0
    material = await extract_material_from_upload(
        file,
        include_pdf_images=requested_image_count > 0,
    )
    try:
        payload = StudyTaskCreate(
            title=title,
            course_id=course_id,
            prompt=prompt,
            provider=provider,
            output_language=output_language,
            summary_point_count=summary_point_count,
            quiz_question_count=quiz_question_count,
            study_day_count=study_day_count,
            requested_image_count=requested_image_count,
            material_text=material.text,
            source_type="pdf" if is_pdf else "text",
            source_name=file.filename,
        )
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=exc.errors()) from exc

    if settings.app_env == "production" and payload.provider not in {"free","offline"}:
        raise HTTPException(422, "Select a supported study mode.")
    task = study_service.create_study_task(db, payload, owner_id=user.id)
    if material.images:
        try:
            asset_service.save_study_assets(db, task.id, material.images)
        except Exception as exc:
            db.delete(task)
            db.commit()
            raise HTTPException(status_code=500, detail="Could not store images extracted from the PDF.") from exc
    dispatch_study_task(task, background_tasks, db)
    return task
