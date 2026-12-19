from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

from fastapi.testclient import TestClient

from backend.app.db.models import StudyTaskRecord
from backend.app.db.session import SessionLocal
from backend.app.main import app


def test_quiz_history() -> None:
    with TestClient(app) as client:
        assert client.get("/api/quizzes").status_code == 401
        payload = {
            "name": "Student",
            "email": f"{uuid4()}@example.org",
            "password": "long-test-password",
        }
        assert client.post("/api/auth/register", json=payload).status_code == 403
        client.headers.update({"X-Study-Request": "1"})
        user = client.post("/api/auth/register", json=payload).json()
        task = str(uuid4())
        question = dict(
            question="Same prompt", options=["yes", "no"], answer="yes", topic="OS"
        )
        with SessionLocal() as db:
            db.add(
                StudyTaskRecord(
                    id=task,
                    owner_id=user["id"],
                    title="OS",
                    status="completed",
                    material_text="text",
                    source_type="text",
                    result={"quiz": [question, question]},
                )
            )
            db.commit()
        url = f"/api/quizzes/{task}"
        a, b = client.get(url).json()["question_ids"]
        assert a != b
        target = f"{url}/attempts/1/answers/{a}"

        def wrong(_: int) -> int:
            return client.put(target, json={"selection": 1}).status_code

        with ThreadPoolExecutor(2) as pool:
            assert list(pool.map(wrong, range(2))) == [200, 200]
        assert client.get("/api/quizzes").json()[0]["answered"] == 1
        assert client.put(target, json={"selection": 0}).status_code == 409
        assert client.put(target, json={"selection": 2}).status_code == 422
        assert client.put(target, json={"selection": True}).status_code == 422
        assert (
            client.put(
                target,
                json={"selection": 1},
                headers={"Origin": "https://other.invalid"},
            ).status_code
            == 403
        )
        assert client.put(
            f"{url}/attempts/2/answers/{b}", json={"selection": 0}
        ).json()["answers"][b]["correct"]
        assert not client.get(url + "?number=1").json()["answers"][a]["correct"]
        client.post("/api/auth/logout")
        assert (
            client.post(
                "/api/auth/register",
                json={**payload, "email": f"{uuid4()}@example.org"},
            ).status_code
            == 201
        )
        assert client.get(url).status_code == wrong(1) == 404
        assert client.get("/api/quizzes").json() == []
