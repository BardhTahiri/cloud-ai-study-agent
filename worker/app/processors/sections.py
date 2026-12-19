"""Bound provider input without network-loaded tokenizer files."""

from collections.abc import Callable

from worker.app.agents.contracts import StudyInput, StudyPackage


def sections(text: str, budget: int) -> list[str]:
    # UTF-8 byte length bounds the token count of byte-level BPE encodings.
    # Preserve all source characters and split at a nearby paragraph where possible.
    if budget < 4:
        raise ValueError("Material budget too small")
    chunks = []
    start = 0
    while start < len(text):
        end = min(len(text), start + budget)
        if len(text[start:end].encode()) > budget:
            end = start + len(
                text[start:end].encode()[:budget].decode("utf8", "ignore")
            )
        if end < len(text):
            halfway = (start + end) // 2
            for separator in ("\n\n", "\n", ". ", " "):
                boundary = text.rfind(separator, halfway, end)
                if boundary >= 0:
                    end = boundary + len(separator)
                    break
        chunks.append(text[start:end])
        start = end
    return chunks


def generate_sections(
    data: StudyInput, budget: int, generate: Callable[[StudyInput], StudyPackage]
) -> StudyPackage:
    chunks = sections(data.material_text, budget)
    if len(chunks) <= 1:
        return generate(data)
    if len(chunks) > min(8, data.summary_point_count, data.quiz_question_count):
        raise ValueError(
            "Select fewer pages or request at least one summary point and question per section."
        )
    outputs = []
    for i, chunk in enumerate(chunks):
        # Request one extra candidate where possible to replace repeated claims.
        updates = {
            "material_text": chunk,
            "summary_point_count": min(20, data.summary_point_count // len(chunks) + 2),
            "quiz_question_count": min(30, data.quiz_question_count // len(chunks) + 2),
        }
        if i:
            updates.update({"requested_image_count": 0, "source_images": []})
        outputs.append(generate(data.model_copy(update=updates)))

    def unique(rows, limit, key=str):
        kept = {}
        streams = [iter(row) for row in rows]
        while len(kept) < limit:
            before = len(kept)
            for stream in streams:
                for item in stream:
                    identity = key(item).strip().casefold()
                    if identity not in kept:
                        kept[identity] = item
                        break
                if len(kept) == limit:
                    break
            if len(kept) == before:
                break
        return list(kept.values())

    summary = unique([out.summary for out in outputs], data.summary_point_count)
    quiz = unique(
        [out.quiz for out in outputs], data.quiz_question_count, lambda q: q.question
    )
    if (
        len(summary) != data.summary_point_count
        or len(quiz) != data.quiz_question_count
    ):
        raise ValueError("Insufficient distinct content across selected sections.")
    days = [
        outputs[i % len(outputs)].study_plan[i] for i in range(data.study_day_count)
    ]
    return StudyPackage(
        title=data.title,
        summary=summary,
        quiz=quiz,
        study_plan=days,
        important_topics=unique([out.important_topics for out in outputs], 10),
        overview_images=outputs[0].overview_images,
    )
