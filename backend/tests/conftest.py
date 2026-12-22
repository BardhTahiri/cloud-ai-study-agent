import os
from tempfile import TemporaryDirectory

import pytest

_sandbox = TemporaryDirectory(prefix="study-tests-")
os.environ["DATABASE_URL"] = f"sqlite:///{_sandbox.name}/study.db"
os.environ["TASK_QUEUE_MODE"] = "local"
os.environ["LLM_BASE_URL"] = ""
os.environ["MATERIAL_CONTAINER_SAS"] = ""


def pytest_sessionfinish(session, exitstatus):
    from backend.app.db.session import engine

    engine.dispose()
    _sandbox.cleanup()


@pytest.fixture(autouse=True)
def clean_attempt_budget():
    from sqlalchemy import delete
    from backend.app.db.models import AuthAttemptRecord
    from backend.app.db.session import SessionLocal, init_db

    init_db()
    with SessionLocal() as db:
        db.execute(delete(AuthAttemptRecord))
        db.commit()
