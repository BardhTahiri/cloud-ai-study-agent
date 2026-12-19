"""Completed packages are immutable. Position distinguishes identical prompts."""

from uuid import NAMESPACE_URL, uuid5


def question_id(task_id: str, position: int) -> str:
    return f"v1-{uuid5(NAMESPACE_URL, f'study:{task_id}:{position}')}"


def correct_choice(question: dict) -> int:
    answer = question.get("correct_option") or question["answer"]
    return (question.get("options") or [answer]).index(answer)
