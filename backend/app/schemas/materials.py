from pydantic import BaseModel, Field
from typing import Literal


class Material(BaseModel):
    id: str
    name: str
    version: int
    page_count: int
    unreadable_pages: list[int]


class FromMaterials(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    prompt: str = Field(max_length=1000)
    provider: Literal["free", "offline", "codex"]
    output_language: Literal["en", "sq"] = "en"
    summary_point_count: int = Field(ge=1, le=20)
    quiz_question_count: int = Field(ge=1, le=30)
    study_day_count: int = Field(ge=1, le=30)
    materials: list[str] = Field(min_length=1, max_length=10)


class Evidence(BaseModel):
    material_id: str
    name: str
    version: int
    page: int
    start: int
    end: int
    quote: str
    chunk_id: str
