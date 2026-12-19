from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field, model_validator


class SourceImage(BaseModel):
    asset_id: str
    page_number: int = Field(ge=1)
    width: int = Field(gt=0)
    height: int = Field(gt=0)
    nearby_text: str = Field(default="", max_length=1200)


class StudyInput(BaseModel):
    title: str
    prompt: str
    provider: Literal["free", "codex", "offline"] | None = None
    output_language: Literal["en", "sq"] = "en"
    summary_point_count: int = Field(default=5, ge=1, le=20)
    quiz_question_count: int = Field(default=6, ge=1, le=30)
    study_day_count: int = Field(default=5, ge=1, le=30)
    requested_image_count: int = Field(default=0, ge=0, le=6)
    source_images: list[SourceImage] = Field(default_factory=list, max_length=24)
    material_text: str


class OverviewImage(BaseModel):
    asset_id: str
    caption: str = Field(min_length=1, max_length=240)
    relevance: str = Field(min_length=1, max_length=400)
    page_number: int = Field(ge=1)


class QuizQuestion(BaseModel):
    question: str
    answer: str
    topic: str
    options: list[str] = Field(min_length=3, max_length=4)
    correct_option: str

    @model_validator(mode="after")
    def correct_option_must_be_available(self) -> "QuizQuestion":
        if self.correct_option not in self.options:
            raise ValueError("correct_option must be one of the quiz options")
        if self.answer != self.correct_option:
            raise ValueError("answer and correct_option must match")
        if len(set(self.options)) != len(self.options):
            raise ValueError("quiz options must be unique")
        return self


class StudyPlanDay(BaseModel):
    day: int
    focus: str
    tasks: list[str]


class StudyPackage(BaseModel):
    title: str
    important_topics: list[str] = Field(min_length=1, max_length=10)
    summary: list[str] = Field(min_length=1, max_length=20)
    quiz: list[QuizQuestion] = Field(min_length=1, max_length=30)
    study_plan: list[StudyPlanDay] = Field(min_length=1, max_length=30)
    overview_images: list[OverviewImage] = Field(default_factory=list, max_length=6)


class GenerationMetadata(BaseModel):
    tier: Literal["offline", "free", "codex"]
    provider: str
    model: str
    fallback_reason: str | None = None


class StudyOutput(StudyPackage):
    generation: GenerationMetadata

    def to_dict(self) -> dict[str, Any]:
        return self.model_dump()
