import os

os.environ["DATABASE_URL"] = "sqlite:///./storage/test_cloud_ai_study_agent.db"
os.environ["TASK_QUEUE_MODE"] = "local"
os.environ["LLM_BASE_URL"] = ""
os.environ["MATERIAL_CONTAINER_SAS"] = ""


import pytest


@pytest.fixture(autouse=True)
def clean_attempt_budget():
    from sqlalchemy import delete
    from backend.app.db.models import AuthAttemptRecord
    from backend.app.db.session import SessionLocal, init_db

    init_db()
    with SessionLocal() as db:
        db.execute(delete(AuthAttemptRecord))
        db.commit()
