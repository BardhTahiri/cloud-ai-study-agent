from __future__ import annotations

import re
from math import ceil

from worker.app.agents.contracts import OverviewImage, QuizQuestion, StudyInput, StudyPackage, StudyPlanDay
from worker.app.processors.text_processor import extract_topics, normalize_text, select_key_sentences


def generate_deterministic_package(study_input: StudyInput) -> StudyPackage:
    material = normalize_text(study_input.material_text)
    if len(material) < 30:
        raise ValueError("Material is too short to generate a study package.")

    topics = extract_topics(f"{study_input.prompt} {material}", limit=10)
    selected_summary = select_key_sentences(
        study_input.material_text,
        topics,
        study_input.prompt,
        limit=study_input.summary_point_count,
    )
    summary = _resize_summary(selected_summary, topics, material, study_input.summary_point_count)
    quiz = _generate_quiz(topics, summary, study_input.quiz_question_count)
    study_plan = _generate_study_plan(topics, summary, study_input.study_day_count)

    if study_input.output_language == "sq":
        # Keep source sentences verbatim. Only the practice instructions are translated.
        for number, question in enumerate(quiz,1):
            topic = question.topic
            question.question = f"{number}. Cila fjali shpjegon tem\u00ebn '{topic}' sipas materialit?"
            alternatives = iter([
                f"{topic} nuk lidhet me materialin e ngarkuar.",
                f"{topic} lidhet vet\u00ebm me paraqitjen grafike.",
                f"{topic} k\u00ebrkon vet\u00ebm m\u00ebsimin p\u00ebrmend\u00ebsh.",
            ])
            question.options = [option if option==question.answer else next(alternatives) for option in question.options]
        for day in study_plan:
            day.tasks = [
                f"Lexo pjes\u00ebn p\u00ebr {day.focus}.",
                "Shpjego iden\u00eb me fjal\u00ebt e tua.",
                "P\u00ebrgjigju pyetjeve t\u00eb kuizit.",
                f"Rishiko fragmentin: {summary[(day.day-1)%len(summary)]}",
            ]

    return StudyPackage(
        title=study_input.title,
        important_topics=topics,
        summary=summary,
        quiz=quiz,
        study_plan=study_plan,
        overview_images=_select_overview_images(study_input),
    )


def _generate_quiz(
    topics: list[str],
    summary: list[str],
    question_count: int,
) -> list[QuizQuestion]:
    questions: list[QuizQuestion] = []
    fallback_answer = summary[0] if summary else "Review the uploaded material and explain the topic in your own words."
    quiz_topics = topics or ["Main Idea"]

    for index in range(1, question_count + 1):
        topic = quiz_topics[(index - 1) % len(quiz_topics)]
        answer = _find_sentence_for_topic(topic, summary) or fallback_answer
        options = _build_quiz_options(topic, answer, index)
        questions.append(
            QuizQuestion(
                question=f"{index}. Which option best explains '{topic}' based on the material?",
                answer=answer,
                topic=topic,
                options=options,
                correct_option=answer,
            )
        )

    return questions


def _generate_study_plan(
    topics: list[str],
    summary: list[str],
    day_count: int,
) -> list[StudyPlanDay]:
    if not topics:
        topics = ["Main Idea", "Key Concepts", "Review"]

    chunk_size = ceil(len(topics) / day_count) if day_count <= len(topics) else 1
    days: list[StudyPlanDay] = []

    for day in range(day_count):
        if day_count <= len(topics):
            day_topics = topics[day * chunk_size : (day + 1) * chunk_size] or topics[-1:]
        else:
            day_topics = [topics[day % len(topics)]]
        focus = ", ".join(day_topics)
        days.append(
            StudyPlanDay(
                day=day + 1,
                focus=focus,
                tasks=[
                    f"Read the section related to {focus}.",
                    "Write a short explanation using your own words.",
                    "Answer the generated quiz questions for this focus area.",
                    _review_task(day, summary),
                ],
            )
        )

    return days


def _resize_summary(
    summary: list[str],
    topics: list[str],
    material: str,
    point_count: int,
) -> list[str]:
    base_points = summary or [material]
    resized = base_points[:point_count]
    while len(resized) < point_count:
        index = len(resized)
        topic = topics[index % len(topics)] if topics else "Key concept"
        source_point = base_points[index % len(base_points)]
        resized.append(f"{topic}: {source_point}")
    return resized


def _find_sentence_for_topic(topic: str, sentences: list[str]) -> str | None:
    topic_lower = topic.lower()
    for sentence in sentences:
        if topic_lower in sentence.lower():
            return sentence
    return None


def _build_quiz_options(topic: str, answer: str, index: int) -> list[str]:
    distractors = [
        f"{topic} is not connected to the uploaded material and can be skipped.",
        f"{topic} only matters for visual design and not for understanding the lesson.",
        f"{topic} is mainly about memorizing words without applying the concept.",
    ]
    options = [answer, *distractors]
    shift = index % len(options)
    return options[shift:] + options[:shift]


def _review_task(day_index: int, summary: list[str]) -> str:
    if not summary:
        return "Create one example that connects the topic to a real academic problem."

    sentence = summary[min(day_index, len(summary) - 1)]
    return f"Review this key point: {sentence}"


def _select_overview_images(study_input: StudyInput) -> list[OverviewImage]:
    target_count = min(study_input.requested_image_count, len(study_input.source_images))
    if target_count == 0:
        return []

    focus_terms = {
        term.lower()
        for term in re.findall(r"[A-Za-z][A-Za-z0-9-]{3,}", study_input.prompt)
        if term.lower() not in {"image", "images", "picture", "pictures", "include", "important"}
    }

    def relevance_score(source_image) -> tuple[int, int]:
        context = source_image.nearby_text.lower()
        score = sum(context.count(term) for term in focus_terms)
        return (-score, source_image.page_number)

    selected = sorted(study_input.source_images, key=relevance_score)[:target_count]
    return [
        OverviewImage(
            asset_id=image.asset_id,
            caption=f"Relevant figure from PDF page {image.page_number}",
            relevance=_context_relevance(image.nearby_text),
            page_number=image.page_number,
        )
        for image in selected
    ]


def _context_relevance(nearby_text: str) -> str:
    context = re.sub(r"\s+", " ", nearby_text).strip()
    if not context:
        return "Included from the source PDF as requested in the learning specifications."
    excerpt = context[:260].rstrip(" ,;:-")
    return f"This figure appears near the source discussion: {excerpt}"
