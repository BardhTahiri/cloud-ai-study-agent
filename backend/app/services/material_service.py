from hashlib import sha256
from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.app.db.models import (
    CourseRecord,
    MaterialRecord,
    TaskMaterial,
    StudyTaskRecord,
)
from backend.app.services import material_storage
from backend.app.services.file_service import _extract_pdf_material
from backend.app.schemas.materials import Material, FromMaterials, Evidence
from backend.app.schemas.study import StudyTaskCreate
from backend.app.services.study_service import create_study_task


def course(db: Session, owner: str, course_id: str) -> CourseRecord:
    record = db.get(CourseRecord, course_id)
    if not record or record.owner_id != owner:
        raise HTTPException(404, "Course not found.")
    return record


def describe(record: MaterialRecord) -> Material:
    return Material(
        id=record.id,
        name=record.name,
        version=record.version,
        page_count=len(record.pages),
        unreadable_pages=[i for i, text in enumerate(record.pages, 1) if not text],
    )


def available(db: Session, owner: str, course_id: str) -> list[Material]:
    course(db, owner, course_id)
    return [
        describe(m)
        for m in db.scalars(
            select(MaterialRecord)
            .where(
                MaterialRecord.course_id == course_id,
                MaterialRecord.digest.is_not(None),
            )
            .order_by(MaterialRecord.name, MaterialRecord.version.desc())
        )
    ]


def save(
    db: Session, owner: str, course_id: str, name: str, content: bytes
) -> Material:
    course(db, owner, course_id)
    if len(content) > 25_000_000:
        raise HTTPException(413, "PDF exceeds 25 MB.")
    if not name.lower().endswith(".pdf") or len(name) > 255:
        raise HTTPException(422, "Choose a PDF with a shorter filename.")
    digest = sha256(content).hexdigest()
    if db.scalar(
        select(MaterialRecord.id).where(
            MaterialRecord.course_id == course_id, MaterialRecord.digest == digest
        )
    ):
        raise HTTPException(409, "This PDF is already in the course.")
    extracted = _extract_pdf_material(content, include_images=False)
    previous = db.scalar(
        select(func.max(MaterialRecord.version)).where(
            MaterialRecord.course_id == course_id, MaterialRecord.name == name
        )
    )
    record = MaterialRecord(
        id=str(uuid4()),
        course_id=course_id,
        name=name,
        version=(previous or 0) + 1,
        digest=digest,
        pages=extracted.pages,
    )
    stored = False
    try:
        db.add(record)
        db.flush()
        material_storage.store(record.id, content)
        stored = True
        db.commit()
    except Exception as exc:
        db.rollback()
        if stored:
            material_storage.delete(record.id)
        if isinstance(exc, IntegrityError):
            raise HTTPException(
                409, "The course changed. Reload the file list."
            ) from exc
        raise
    return describe(record)


def owned(db: Session, owner: str, key: str) -> MaterialRecord:
    item = db.get(MaterialRecord, key)
    if item is None or not item.digest:
        raise HTTPException(404, "Material not found.")
    course(db, owner, item.course_id)
    return item


def remove(db: Session, owner: str, key: str) -> None:
    item = owned(db, owner, key)
    material_storage.delete(item.id)
    item.digest = None
    item.pages = []
    db.commit()


def create(
    db: Session, owner: str, course_id: str, data: FromMaterials
) -> StudyTaskRecord:
    course(db, owner, course_id)
    items = [owned(db, owner, k) for k in dict.fromkeys(data.materials)]
    if any(m.course_id != course_id for m in items):
        raise HTTPException(404, "Material not found.")
    body = "\n\n".join(page for m in items for page in m.pages if page)
    if not 30 <= len(body) <= 1_000_000:
        raise HTTPException(
            422, "Select between 30 and 1,000,000 characters of readable material."
        )
    payload = StudyTaskCreate(
        **data.model_dump(exclude={"materials"}),
        course_id=course_id,
        material_text=body,
        source_type="pdf",
        source_name=f"{len(items)} course PDF(s)",
    )
    task = create_study_task(db, payload, owner_id=owner, commit=False)
    db.flush()
    db.add_all(TaskMaterial(task_id=task.id, material_id=m.id) for m in items)
    db.commit()
    return task


def citations(db: Session, owner: str, task_id: str) -> dict[str, Evidence]:
    task = db.get(StudyTaskRecord, task_id)
    if not task or task.owner_id != owner:
        raise HTTPException(404, "Package not found.")
    result = task.result or {}
    claims = {f"summary-{i}": text for i, text in enumerate(result.get("summary", []))}
    claims.update(
        {f"quiz-{i}": q["answer"] for i, q in enumerate(result.get("quiz", []))}
    )
    pages = db.scalars(
        select(MaterialRecord)
        .join(TaskMaterial)
        .join(CourseRecord)
        .where(
            TaskMaterial.task_id == task_id,
            CourseRecord.owner_id == owner,
            MaterialRecord.digest.is_not(None),
        )
        .order_by(MaterialRecord.id)
    )
    found: dict[str, Evidence] = {}
    for item in pages:
        for page, text in enumerate(item.pages, 1):
            for key, claim in claims.items():
                if key in found or len(claim.strip()) < 12:
                    continue
                start = text.find(claim)
                if start >= 0:
                    found[key] = Evidence(
                        material_id=item.id,
                        name=item.name,
                        version=item.version,
                        page=page,
                        quote=claim,
                        start=start,
                        end=start + len(claim),
                        chunk_id=f"{item.id}:{page}:{start}:{start + len(claim)}",
                    )
    return found
