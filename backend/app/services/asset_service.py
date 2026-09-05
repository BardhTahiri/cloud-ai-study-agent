from __future__ import annotations

from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.app.core.config import settings
from backend.app.db.models import StudyAssetRecord
from backend.app.models.entities import utc_now
from backend.app.services.file_service import ExtractedImage
from worker.app.agents.contracts import SourceImage


def save_study_assets(
    db: Session,
    task_id: str,
    images: list[ExtractedImage],
) -> list[StudyAssetRecord]:
    if not images:
        return []

    task_directory = _resolve_storage_path(f"{task_id}/images")
    task_directory.mkdir(parents=True, exist_ok=True)
    saved_paths: list[Path] = []
    records: list[StudyAssetRecord] = []

    try:
        for image in images:
            asset_id = str(uuid4())
            storage_key = f"{task_id}/images/{asset_id}{image.extension}"
            path = _resolve_storage_path(storage_key)
            path.write_bytes(image.content)
            saved_paths.append(path)
            record = StudyAssetRecord(
                id=asset_id,
                task_id=task_id,
                page_number=image.page_number,
                storage_key=storage_key,
                media_type=image.media_type,
                width=image.width,
                height=image.height,
                byte_size=len(image.content),
                nearby_text=image.nearby_text,
                created_at=utc_now(),
            )
            db.add(record)
            records.append(record)
        db.commit()
    except Exception:
        db.rollback()
        for path in saved_paths:
            path.unlink(missing_ok=True)
        raise

    return records


def list_source_images(db: Session, task_id: str) -> list[SourceImage]:
    records = db.execute(
        select(StudyAssetRecord)
        .where(StudyAssetRecord.task_id == task_id)
        .order_by(StudyAssetRecord.page_number, StudyAssetRecord.created_at)
    ).scalars().all()
    return [
        SourceImage(
            asset_id=record.id,
            page_number=record.page_number,
            width=record.width,
            height=record.height,
            nearby_text=record.nearby_text[:1200],
        )
        for record in records
    ]


def get_asset(db: Session, task_id: str, asset_id: str) -> tuple[StudyAssetRecord, Path]:
    record = db.get(StudyAssetRecord, asset_id)
    if record is None or record.task_id != task_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study image not found")

    path = _resolve_storage_path(record.storage_key)
    if not path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study image file not found")
    return record, path


def delete_task_assets(db: Session, task_id: str) -> None:
    records = db.execute(
        select(StudyAssetRecord).where(StudyAssetRecord.task_id == task_id)
    ).scalars().all()
    for record in records:
        _resolve_storage_path(record.storage_key).unlink(missing_ok=True)
        db.delete(record)

    images_directory = _resolve_storage_path(f"{task_id}/images")
    task_directory = _resolve_storage_path(task_id)
    for directory in (images_directory, task_directory):
        try:
            directory.rmdir()
        except OSError:
            pass


def _storage_root() -> Path:
    root = Path(settings.local_storage_path).expanduser().resolve()
    root.mkdir(parents=True, exist_ok=True)
    return root


def _resolve_storage_path(storage_key: str) -> Path:
    root = _storage_root()
    path = (root / storage_key).resolve()
    if not path.is_relative_to(root):
        raise ValueError("Study asset path escapes the configured storage directory.")
    return path
