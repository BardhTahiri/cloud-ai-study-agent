from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.api.routes.auth import get_current_user
from backend.app.db.models import UserRecord
from backend.app.db.session import get_db
from backend.app.schemas.study import CourseCreate, CourseResponse
from backend.app.services import study_service

router = APIRouter(prefix="/courses", tags=["courses"])


@router.get("", response_model=list[CourseResponse])
def list_courses(user: UserRecord = Depends(get_current_user), db: Session = Depends(get_db)) -> list:
    return study_service.list_courses(db, owner_id=user.id)


@router.post("", response_model=CourseResponse, status_code=201)
def create_course(payload: CourseCreate, user: UserRecord = Depends(get_current_user), db: Session = Depends(get_db)):
    return study_service.create_course(db, payload, owner_id=user.id)
