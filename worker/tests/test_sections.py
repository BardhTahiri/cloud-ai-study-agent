from worker.app.agents.contracts import StudyInput
from worker.app.agents.deterministic_agent import generate_deterministic_package
from worker.app.processors.sections import generate_sections, sections
import pytest


def test_lossless_sections_and_tail():
    text = (
        "Memory frames map virtual addresses. " * 325
        + "\n\n"
        + "Cobalt scheduler has a time quantum of 37 milliseconds. " * 12
    )
    chunks = sections(text, 12000)
    assert "".join(chunks) == text and len(chunks) == 2
    seen = []

    def capture(data):
        seen.append(data.material_text)
        return generate_deterministic_package(data)

    data = StudyInput(
        title="OS",
        prompt="cobalt",
        material_text=text,
        summary_point_count=2,
        quiz_question_count=2,
    )
    result = generate_sections(data, 12000, capture)
    assert "".join(seen) == text and "37 milliseconds" in result.summary[1]
    assert len(result.quiz) == 2
    with pytest.raises(ValueError):
        generate_sections(data, 100, capture)
    unicode_text = "\u00eb\u00e7 = 42\n" * 100
    parts = sections(unicode_text, 41)
    assert "".join(parts) == unicode_text and all(len(p.encode()) <= 41 for p in parts)
