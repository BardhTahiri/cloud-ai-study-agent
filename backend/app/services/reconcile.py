"""Poll accepted remote jobs even when no browser is open."""

import asyncio
import logging
from datetime import timedelta

from sqlalchemy import select

from backend.app.db.models import StudyTaskRecord
from backend.app.db.session import SessionLocal
from backend.app.models.entities import utc_now
from backend.app.services.study_service import _sync_active_cloud_tasks


def sync_batch() -> None:
    with SessionLocal() as db:
        tasks = db.scalars(
            select(StudyTaskRecord)
            .where(
                StudyTaskRecord.status.in_(["pending", "processing"]),
                StudyTaskRecord.agent_job_id.is_not(None),
            )
            .order_by(StudyTaskRecord.updated_at)
            .limit(5)
            .with_for_update(skip_locked=True)
        ).all()
        for task in tasks:
            if task.created_at.replace(tzinfo=utc_now().tzinfo) < utc_now() - timedelta(
                days=7
            ):
                task.status = "failed"
                task.error = "The cloud result expired. Please regenerate this package."
        _sync_active_cloud_tasks(db, list(tasks))
        db.commit()


async def reconcile() -> None:
    while True:
        try:
            await asyncio.to_thread(sync_batch)
        except Exception:
            logging.getLogger(__name__).warning("Cloud reconciliation unavailable")
        await asyncio.sleep(10)
