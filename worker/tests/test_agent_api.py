from types import SimpleNamespace

from celery import states
from fastapi.testclient import TestClient

from worker.app import api as agent_api


STUDY_INPUT = {
    "title": "Cloud queues",
    "prompt": "Focus on background processing.",
    "provider": "free",
    "summary_point_count": 9,
    "quiz_question_count": 12,
    "study_day_count": 14,
    "requested_image_count": 1,
    "source_images": [
        {
            "asset_id": "pdf-image-1",
            "page_number": 3,
            "width": 900,
            "height": 600,
            "nearby_text": "A diagram compares synchronous requests with background queues.",
        }
    ],
    "material_text": (
        "A cloud queue lets an API submit work without performing generation in the request. "
        "A worker receives the queued material and generates a structured study package."
    ),
}

STUDY_OUTPUT = {
    "title": "Cloud queues",
    "important_topics": ["Queues"],
    "summary": ["Queues connect the agent API to a background worker."],
    "quiz": [
        {
            "question": "What connects the API and worker?",
            "answer": "A queue",
            "topic": "Queues",
            "options": ["A queue", "A stylesheet", "A browser cookie"],
            "correct_option": "A queue",
        }
    ],
    "study_plan": [{"day": 1, "focus": "Queues", "tasks": ["Review queue behavior."]}],
    "overview_images": [
        {
            "asset_id": "pdf-image-1",
            "caption": "Background queue architecture",
            "relevance": "The figure supports the explanation of asynchronous processing.",
            "page_number": 3,
        }
    ],
    "generation": {
        "tier": "offline",
        "provider": "deterministic",
        "model": "local-rules",
        "fallback_reason": None,
    },
}


def test_agent_api_requires_configured_key(monkeypatch):
    monkeypatch.setattr(agent_api.settings, "api_key", "test-secret")

    with TestClient(agent_api.app) as client:
        response = client.post("/jobs", json=STUDY_INPUT)

    assert response.status_code == 401


def test_agent_api_submits_job_and_returns_result(monkeypatch):
    monkeypatch.setattr(agent_api.settings, "api_key", "test-secret")
    submitted_payloads = []

    def submit_job(payload):
        submitted_payloads.append(payload)
        return SimpleNamespace(id="cloud-job-1")

    monkeypatch.setattr(
        agent_api.process_study_package,
        "delay",
        submit_job,
    )

    with TestClient(agent_api.app) as client:
        accepted = client.post(
            "/jobs",
            json=STUDY_INPUT,
            headers={"X-Agent-API-Key": "test-secret"},
        )

        assert accepted.status_code == 202
        assert accepted.json() == {"job_id": "cloud-job-1", "status": "pending", "progress": 0}
        assert submitted_payloads[0]["provider"] == "free"
        assert submitted_payloads[0]["summary_point_count"] == 9
        assert submitted_payloads[0]["quiz_question_count"] == 12
        assert submitted_payloads[0]["study_day_count"] == 14
        assert submitted_payloads[0]["requested_image_count"] == 1
        assert submitted_payloads[0]["source_images"][0]["asset_id"] == "pdf-image-1"

        fake_result = SimpleNamespace(state=states.SUCCESS, info=STUDY_OUTPUT, result=STUDY_OUTPUT)
        monkeypatch.setattr(agent_api.celery_app, "AsyncResult", lambda job_id: fake_result)
        completed = client.get(
            "/jobs/cloud-job-1",
            headers={"X-Agent-API-Key": "test-secret"},
        )

    assert completed.status_code == 200
    assert completed.json()["status"] == "completed"
    assert completed.json()["result"] == STUDY_OUTPUT


def test_agent_api_reports_provider_retry_as_processing(monkeypatch):
    monkeypatch.setattr(agent_api.settings, "api_key", "test-secret")
    retrying_result = SimpleNamespace(
        state=states.RETRY,
        info=RuntimeError("provider temporarily unavailable"),
        result=None,
    )
    monkeypatch.setattr(agent_api.celery_app, "AsyncResult", lambda job_id: retrying_result)

    with TestClient(agent_api.app) as client:
        response = client.get(
            "/jobs/retrying-job",
            headers={"X-Agent-API-Key": "test-secret"},
        )

    assert response.status_code == 200
    assert response.json() == {
        "job_id": "retrying-job",
        "status": "processing",
        "progress": 35,
        "result": None,
        "error": None,
    }
