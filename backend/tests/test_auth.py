import os
from datetime import datetime, timedelta, timezone
from uuid import uuid4

os.environ["DATABASE_URL"] = "sqlite:///./storage/test_cloud_ai_study_agent.db"
os.environ["TASK_QUEUE_MODE"] = "local"

from fastapi.testclient import TestClient
from sqlalchemy import delete, select
from backend.app.main import app
from backend.app.db.session import SessionLocal
from backend.app.db.models import AuthAttemptRecord, AuthSessionRecord, UserRecord
import pytest


@pytest.fixture(autouse=True)
def clean_attempt_budget():
    with TestClient(app):
        with SessionLocal() as db:
            db.execute(delete(AuthAttemptRecord))
            db.commit()


def account(client):
    payload = {"name": "Test Student", "email": f"{uuid4()}@example.com", "password": "a-long-test-password"}
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 201
    assert "httponly" in response.headers["set-cookie"].lower()
    assert "samesite=lax" in response.headers["set-cookie"].lower()
    return payload, response.json()


def test_account_lifecycle_and_revocation():
    with TestClient(app) as client:
        payload, user = account(client)
        token = client.cookies.get("study_session")
        assert client.get("/api/auth/me").json() == user
        assert "password" not in str(user)
        with SessionLocal() as db:
            stored = db.get(UserRecord, user["id"])
            assert stored.password_hash != payload["password"]
        assert client.post("/api/auth/logout").status_code == 204
        assert client.get("/api/auth/me").status_code == 401
        client.cookies.set("study_session", token)
        assert client.get("/api/auth/me").status_code == 401
        client.cookies.clear()
        assert client.post("/api/auth/login", json={**payload, "password": "incorrect-password"}).status_code == 401
        assert client.post("/api/auth/login", json=payload).status_code == 200
        assert client.get("/api/auth/me").json()["id"] == user["id"]
        with SessionLocal() as db:
            session = db.execute(select(AuthSessionRecord).where(AuthSessionRecord.user_id == user["id"])).scalar_one()
            session.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
            db.commit()
        assert client.get("/api/auth/me").status_code == 401


def test_private_workspace_and_cross_user_access(monkeypatch):
    from backend.app.api.routes import study_tasks
    monkeypatch.setattr(study_tasks, "dispatch_study_task", lambda *args: None)
    with TestClient(app) as first, TestClient(app) as second:
        account(first)
        account(second)
        course = first.post("/api/courses", json={"name": "Private course"}).json()
        task = first.post("/api/study-tasks", json={"title": "Private notes", "course_id": course["id"], "source_type": "text", "material_text": "Cloud computing provides scalable infrastructure and on-demand resources. Students review these concepts using their own course materials."})
        assert task.status_code == 202
        task_id = task.json()["id"]
        assert len(first.get("/api/study-tasks").json()) == 1
        assert second.get("/api/study-tasks").json() == []
        assert second.get("/api/courses").json() == []
        assert second.get(f"/api/study-tasks/{task_id}").status_code == 404
        assert second.delete(f"/api/study-tasks/{task_id}").status_code == 404
        assert second.get(f"/api/study-tasks/{task_id}/assets/anything").status_code == 404
        assert second.post("/api/study-tasks", json={**task.json(), "material_text": "Cloud computing provides scalable infrastructure and on-demand resources. Students review these concepts using their own course materials."}).status_code == 404
        assert first.get(f"/api/study-tasks/{task_id}").status_code == 200


def test_auth_validation_and_origin():
    with TestClient(app) as client:
        assert client.get("/api/courses").status_code == 401
        assert client.get("/api/study-tasks").status_code == 401
        assert client.post("/api/study-tasks/upload").status_code == 401
        assert client.post("/api/auth/register", json={"name": " ", "email": "bad", "password": "short"}).status_code == 422
        payload, user = account(client)
        assert client.post("/api/auth/register", json={**payload, "email": payload["email"].upper()}).status_code == 409
        assert client.post("/api/auth/logout", headers={"Origin": "https://untrusted.example"}).status_code == 403
        assert client.post("/api/courses", json={"name": "Rejected"}, headers={"Origin": "https://untrusted.example"}).status_code == 403
        assert client.get("/api/auth/me").json()["id"] == user["id"]


def test_rate_limit_blocks_password_work():
    import hashlib
    with TestClient(app) as client:
        with SessionLocal() as db:
            for _ in range(30):
                db.add(AuthAttemptRecord(id=str(uuid4()), client_hash=hashlib.sha256(b"testclient").hexdigest(), created_at=datetime.now(timezone.utc)))
            db.commit()
        response = client.post("/api/auth/login", json={"email": "student@example.com", "password": "a-long-test-password"})
        assert response.status_code == 429
        assert response.headers["retry-after"] == "900"
