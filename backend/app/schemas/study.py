from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field
from pydantic.config import ConfigDict

from backend.app.models.entities import TaskStatus


class CourseCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    description: str = Field(default="", max_length=500)


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    description: str
    created_at: datetime


class StudyTaskCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=160)
    course_id: str | None = None
    prompt: str = Field(default="", max_length=1000)
    provider: Literal["free", "codex", "offline"] | None = None
    output_language: Literal["en", "sq"] = "en"
    summary_point_count: int = Field(default=5, ge=1, le=20)
    quiz_question_count: int = Field(default=6, ge=1, le=30)
    study_day_count: int = Field(default=5, ge=1, le=30)
    requested_image_count: int = Field(default=0, ge=0, le=6)
    material_text: str = Field(..., min_length=30, max_length=1000000)
    source_type: Literal["prompt", "text", "pdf"] = "text"
    source_name: str | None = None


class StudyTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    course_id: str | None
    prompt: str
    provider: Literal["free", "codex", "offline"] | None
    output_language: Literal["en", "sq"] = "en"
    summary_point_count: int
    quiz_question_count: int
    study_day_count: int
    requested_image_count: int
    source_type: str
    source_name: str | None
    status: TaskStatus
    progress: int
    result: dict[str, Any] | None
    error: str | None
    created_at: datetime
    updated_at: datetime


class HealthResponse(BaseModel):
    status: str
    service: str
    database: str
