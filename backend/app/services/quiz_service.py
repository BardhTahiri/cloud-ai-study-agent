from datetime import timezone

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.orm import Session

from backend.app.db.models import QuizAnswer, QuizAttempt, StudyTaskRecord
from backend.app.domain.quiz import correct_choice, question_id
from backend.app.schemas.quiz import Activity, Attempt, SavedAnswer


def _package(
    db: Session, student: str, task: str, *, lock: bool = False
) -> dict[str, dict]:
    query = select(StudyTaskRecord).where(
        StudyTaskRecord.id == task, StudyTaskRecord.owner_id == student
    )
    record = db.scalar(query.with_for_update() if lock else query)
    if not record:
        raise HTTPException(404, "Package not found")
    questions = (record.result or {}).get("quiz")
    if record.status != "completed" or not questions:
        raise HTTPException(409, "This package has no available quiz.")
    return {question_id(task, i): q for i, q in enumerate(questions)}


def _latest(db: Session, student: str, task: str) -> int:
    return (
        db.scalar(
            select(func.max(QuizAttempt.number)).where(
                QuizAttempt.task_id == task, QuizAttempt.student_id == student
            )
        )
        or 0
    )


def read(db: Session, student: str, task: str, number: int | None = None) -> Attempt:
    questions = _package(db, student, task)
    latest = _latest(db, student, task) or 1
    number = number or latest
    if number > latest:
        raise HTTPException(404, "Attempt not found")
    rows = db.scalars(
        select(QuizAnswer)
        .join(QuizAttempt)
        .where(
            QuizAttempt.student_id == student,
            QuizAnswer.task_id == task,
            QuizAnswer.number == number,
        )
    )
    return Attempt(
        number=number,
        latest=latest,
        question_ids=list(questions),
        answers={
            row.question_id: SavedAnswer(
                selection=row.selection,
                correct=row.correct,
                correct_index=correct_choice(questions[row.question_id]),
                answered_at=row.answered_at.replace(tzinfo=timezone.utc),
            )
            for row in rows
        },
    )


def submit(
    db: Session, student: str, task: str, number: int, key: str, selection: int
) -> Attempt:
    questions = _package(db, student, task, lock=True)
    if key not in questions:
        raise HTTPException(404, "Question not found")
    q = questions[key]
    if selection >= len(q.get("options") or [q.get("answer")]):
        raise HTTPException(422, "Choose an available option.")
    latest = _latest(db, student, task)
    if number > latest + 1:
        raise HTTPException(409, "Reload the latest attempt.")
    insert = pg_insert if db.get_bind().dialect.name == "postgresql" else sqlite_insert
    if number == latest + 1:
        db.execute(
            insert(QuizAttempt)
            .values(task_id=task, student_id=student, number=number)
            .on_conflict_do_nothing()
        )
    attempt = db.get(QuizAttempt, (task, number))
    if not attempt or attempt.student_id != student:
        raise HTTPException(404, "Attempt not found")
    if number == _latest(db, student, task):
        db.execute(
            insert(QuizAnswer)
            .values(
                task_id=task,
                number=number,
                question_id=key,
                topic=q.get("topic") or "",
                selection=selection,
                correct=selection == correct_choice(q),
            )
            .on_conflict_do_nothing()
        )
    saved = db.get(QuizAnswer, (task, number, key))
    if not saved or saved.selection != selection:
        raise HTTPException(
            409, "This attempt changed. Reload to see the saved answers."
        )
    result = read(db, student, task, number)
    db.commit()
    return result


def recent(db: Session, student: str) -> list[Activity]:
    latest = (
        select(QuizAttempt.task_id, func.max(QuizAttempt.number).label("number"))
        .where(QuizAttempt.student_id == student)
        .group_by(QuizAttempt.task_id)
        .subquery()
    )
    updated = func.max(QuizAnswer.answered_at)
    rows = db.execute(
        select(StudyTaskRecord, QuizAnswer.number, func.count(), updated)
        .join(QuizAnswer, QuizAnswer.task_id == StudyTaskRecord.id)
        .join(
            latest,
            (latest.c.task_id == QuizAnswer.task_id)
            & (latest.c.number == QuizAnswer.number),
        )
        .where(StudyTaskRecord.owner_id == student)
        .group_by(StudyTaskRecord.id, QuizAnswer.number)
        .order_by(updated.desc())
        .limit(3)
    )
    return [
        Activity(
            task_id=t.id,
            title=t.title,
            number=n,
            answered=count,
            total=len(t.result["quiz"]),
            updated_at=stamp.replace(tzinfo=timezone.utc),
        )
        for t, n, count, stamp in rows
    ]
