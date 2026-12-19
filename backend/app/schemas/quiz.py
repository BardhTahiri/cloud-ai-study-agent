from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class Selection(BaseModel):
    model_config = ConfigDict(extra="forbid")
    selection: int = Field(strict=True, ge=0, le=99)


class SavedAnswer(Selection):
    correct: bool
    correct_index: int
    answered_at: datetime


class Attempt(BaseModel):
    number: int
    latest: int
    question_ids: list[str]
    answers: dict[str, SavedAnswer]


class Activity(BaseModel):
    task_id: str
    title: str
    number: int
    answered: int
    total: int
    updated_at: datetime
