from io import BytesIO
from uuid import uuid4

from fastapi.testclient import TestClient
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, NameObject, DictionaryObject

from backend.app.core.config import settings
from backend.app.main import app
from backend.app.services import study_service
from backend.app.db.session import SessionLocal


def pdf(*pages: str) -> bytes:
    writer = PdfWriter()
    for content in pages:
        page = writer.add_blank_page(600, 800)
        font = DictionaryObject(
            {
                NameObject("/Type"): NameObject("/Font"),
                NameObject("/Subtype"): NameObject("/Type1"),
                NameObject("/BaseFont"): NameObject("/Helvetica"),
            }
        )
        page[NameObject("/Resources")] = DictionaryObject(
            {NameObject("/Font"): DictionaryObject({NameObject("/F1"): font})}
        )
        stream = DecodedStreamObject()
        stream.set_data(f"BT /F1 12 Tf 50 700 Td ({content}) Tj ET".encode())
        page[NameObject("/Contents")] = stream
    output = BytesIO()
    writer.write(output)
    return output.getvalue()


def test_material_versions_and_evidence(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "local_storage_path", str(tmp_path))
    with (
        TestClient(app, headers={"X-Study-Request": "1"}) as a,
        TestClient(app, headers={"X-Study-Request": "1"}) as b,
    ):
        for client in (a, b):
            assert (
                client.post(
                    "/api/auth/register",
                    json=dict(
                        email=f"{uuid4()}@example.org",
                        password="test-password-123",
                        name="Student",
                    ),
                ).status_code
                == 201
            )
        owner = a.get("/api/auth/me").json()["id"]
        url = (
            "/api/courses/"
            + a.post("/api/courses", json={"name": "Operating systems"}).json()["id"]
        )

        def upload(content):
            return a.post(
                url + "/materials",
                files={"file": ("lecture.pdf", content, "application/pdf")},
            )

        assert upload(b"untrusted raw data" * 12).status_code == 422
        assert upload(pdf("")).status_code == 422
        first = pdf(*(["Virtual memory maps addresses to physical frames. " * 5] * 55))
        one = upload(first).json()
        assert upload(first).status_code == 409
        fact = "The unique cobalt scheduler uses a quantum of 37 milliseconds."
        second = pdf("CPU scheduling", fact)
        two = upload(second).json()
        assert two["version"] == 2
        assert b.get(url + "/materials").status_code == 404
        response = a.post(
            url + "/packages",
            json=dict(
                title="Operating systems",
                prompt="cobalt scheduler quantum",
                provider="offline",
                output_language="sq",
                summary_point_count=5,
                quiz_question_count=6,
                study_day_count=2,
                materials=[one["id"], two["id"]],
            ),
        )
        assert response.status_code == 202
        task = response.json()["id"]
        with SessionLocal() as db:
            record = study_service.get_task(db, task, owner)
            data = study_service.build_study_input(db, record)
            assert data.output_language == "sq"
            assert "tem\u00ebn" in record.result["quiz"][0]["question"]
            assert len(data.material_text) > 12000 and data.material_text.endswith(fact)
        endpoint = f"/api/study-tasks/{task}/evidence"
        citations = a.get(endpoint).json()
        assert b.get(endpoint).status_code == 404
        match = next(c for c in citations.values() if c["quote"] == fact)
        assert match["page"] == 2 and match["material_id"] == two["id"]
        source = "/api/materials/" + two["id"]
        assert a.get(source + "/pages/2").content == second
        assert a.get(source + "/pages/3").status_code == 404
        assert b.get(source + "/pages/2").status_code == 404
        assert b.delete(source).status_code == 404
        assert a.delete(source).status_code == 204
        assert a.get(source + "/pages/2").status_code == 404
        assert match not in a.get(endpoint).json().values()
