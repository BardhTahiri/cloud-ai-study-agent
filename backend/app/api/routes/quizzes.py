from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query
from sqlalchemy.orm import Session

from backend.app.api.routes.auth import get_current_user
from backend.app.db.models import UserRecord
from backend.app.db.session import get_db
from backend.app.schemas.quiz import Activity, Attempt, Selection
from backend.app.services import quiz_service

router = APIRouter(
    prefix="/quizzes",
    tags=["Practice"],
    responses={
        401: {"description": "Sign in required"},
        403: {"description": "Origin rejected"},
        404: {"description": "Private or missing resource"},
        409: {"description": "Attempt changed or quiz unavailable"},
    },
)
Database = Annotated[Session, Depends(get_db)]
Student = Annotated[UserRecord, Depends(get_current_user)]


@router.get("")
def recent(db: Database, user: Student) -> list[Activity]:
    """Three most recently practised packages, newest first."""
    return quiz_service.recent(db, user.id)


@router.get("/{task}")
def resume(
    task: str,
    db: Database,
    user: Student,
    number: Annotated[int | None, Query(ge=1, le=2147483647)] = None,
) -> Attempt:
    """Read a prior attempt or resume the latest. No writes on read."""
    return quiz_service.read(db, user.id, task, number)


@router.put("/{task}/attempts/{number}/answers/{key}")
def answer(
    task: str,
    number: Annotated[int, Path(ge=1, le=2147483647)],
    key: str,
    body: Selection,
    db: Database,
    user: Student,
) -> Attempt:
    """Save one zero-based selection. The first answer creates an attempt. Use latest + 1 to retry."""
    return quiz_service.submit(db, user.id, task, number, key, body.selection)
