from typing import Annotated
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, UploadFile
from hashlib import sha256
from fastapi.responses import Response
from backend.app.services import material_storage
from sqlalchemy.orm import Session

from backend.app.api.routes.auth import get_current_user
from backend.app.api.routes.study_tasks import generation_budget
from backend.app.core.config import settings
from backend.app.db.models import UserRecord
from backend.app.db.session import get_db
from backend.app.schemas.materials import Material, FromMaterials, Evidence
from backend.app.schemas.study import StudyTaskResponse
from backend.app.services import material_service as materials
from backend.app.services.task_dispatcher import dispatch_study_task

router = APIRouter(
    tags=["Course materials"],
    responses={
        401: {"description": "Login required"},
        404: {"description": "Resource not found"},
    },
)
Student = Annotated[UserRecord, Depends(get_current_user)]
Database = Annotated[Session, Depends(get_db)]


@router.get("/courses/{course_id}/materials")
def available(course_id: str, user: Student, db: Database) -> list[Material]:
    return materials.available(db, user.id, course_id)


@router.post(
    "/courses/{course_id}/materials",
    status_code=201,
    responses={
        409: {"description": "Duplicate material"},
        413: {"description": "PDF exceeds 25 MB or one million characters"},
    },
)
def upload(course_id: str, file: UploadFile, user: Student, db: Database) -> Material:
    return materials.save(
        db, user.id, course_id, file.filename or "", file.file.read(25_000_001)
    )


@router.delete("/materials/{key}", status_code=204)
def remove(key: str, user: Student, db: Database) -> None:
    materials.remove(db, user.id, key)


@router.get(
    "/materials/{key}/pages/{page}",
    response_class=Response,
    responses={200: {"content": {"application/pdf": {}}}},
)
def document(key: str, page: int, user: Student, db: Database) -> Response:
    item = materials.owned(db, user.id, key)
    if not 1 <= page <= len(item.pages):
        raise HTTPException(404, "Page not found.")
    content = material_storage.read(item.id)
    if sha256(content).hexdigest() != item.digest:
        raise HTTPException(409, "Stored content does not match this document version.")
    return Response(
        content,
        media_type="application/pdf",
        headers={"Content-Disposition": "inline", "X-Content-Type-Options": "nosniff"},
    )


@router.post(
    "/courses/{course_id}/packages",
    status_code=202,
    response_model=StudyTaskResponse,
    dependencies=[Depends(generation_budget)],
)
def generate(
    course_id: str,
    data: FromMaterials,
    background: BackgroundTasks,
    user: Student,
    db: Database,
):
    if settings.app_env == "production" and data.provider == "codex":
        raise HTTPException(422, "Select a supported study mode.")
    task = materials.create(db, user.id, course_id, data)
    dispatch_study_task(task, background, db)
    return task


@router.get("/study-tasks/{task}/evidence")
def citations(task: str, user: Student, db: Database) -> dict[str, Evidence]:
    """Only exact matches in still-authorized PDF pages. Offsets are zero-based, end exclusive."""
    return materials.citations(db, user.id, task)
