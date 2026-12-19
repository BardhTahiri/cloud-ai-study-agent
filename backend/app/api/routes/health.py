import os
from fastapi import APIRouter, HTTPException
from sqlalchemy import text

from backend.app.core.config import settings
from backend.app.db.session import engine
from backend.app.schemas.study import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    return HealthResponse(status="ok", service=settings.app_name, database=engine.dialect.name)


@router.get("/ready")
def ready() -> dict[str,str]:
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT output_language FROM study_tasks LIMIT 0"))
    except Exception:
        raise HTTPException(503,"Database unavailable")
    return {"status":"ok","revision":os.getenv("APP_REVISION","local")}
