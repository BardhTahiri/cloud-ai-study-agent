from __future__ import annotations

from pathlib import Path
from uuid import uuid4

from sqlalchemy import create_engine, event, inspect, select, text
from sqlalchemy.orm import Session, sessionmaker

from backend.app.core.config import settings
from backend.app.db.models import Base, CourseRecord
from backend.app.models.entities import utc_now


def _normalize_database_url(url: str) -> str:
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+psycopg://", 1)
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+psycopg://", 1)
    return url


def _ensure_sqlite_directory(url: str) -> None:
    if not url.startswith("sqlite:///"):
        return

    raw_path = url.removeprefix("sqlite:///")
    if raw_path == ":memory:":
        return

    db_path = Path(raw_path)
    if not db_path.is_absolute():
        db_path = Path.cwd() / db_path
    db_path.parent.mkdir(parents=True, exist_ok=True)


database_url = _normalize_database_url(settings.database_url)
_ensure_sqlite_directory(database_url)

connect_args = {"check_same_thread": False} if database_url.startswith("sqlite") else {}

engine = create_engine(database_url, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)

if database_url.startswith("sqlite"):

    @event.listens_for(engine, "connect")
    def enable_sqlite_foreign_keys(dbapi_connection, connection_record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


def init_db() -> None:
    if engine.dialect.name == "postgresql":
        with engine.connect() as connection:
            if not connection.scalar(text("SELECT 1 FROM schema_history WHERE name='0008_output_language.sql'")):
                raise RuntimeError("Apply the PostgreSQL migrations before starting the API")
        return
    if settings.app_env == "production":
        raise RuntimeError("Production requires PostgreSQL")
    Base.metadata.create_all(bind=engine)
    for table in ("courses", "study_tasks"):
        if "owner_id" not in {column["name"] for column in inspect(engine).get_columns(table)}:
            with engine.begin() as connection:
                connection.execute(text(f"ALTER TABLE {table} ADD COLUMN owner_id VARCHAR(36) REFERENCES users(id)"))
                connection.execute(text(f"CREATE INDEX ix_{table}_owner_id ON {table}(owner_id)"))
    _ensure_study_task_columns()
    with SessionLocal() as db:
        _seed_default_course(db)


def _ensure_study_task_columns() -> None:
    columns = {column["name"] for column in inspect(engine).get_columns("study_tasks")}
    if "output_language" not in columns:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE study_tasks ADD COLUMN output_language VARCHAR(2) NOT NULL DEFAULT 'en'"))
    missing_agent_job_id = "agent_job_id" not in columns
    missing_provider = "provider" not in columns
    missing_summary_point_count = "summary_point_count" not in columns
    missing_quiz_question_count = "quiz_question_count" not in columns
    missing_study_day_count = "study_day_count" not in columns
    missing_requested_image_count = "requested_image_count" not in columns
    if not any(
        (
            missing_agent_job_id,
            missing_provider,
            missing_summary_point_count,
            missing_quiz_question_count,
            missing_study_day_count,
            missing_requested_image_count,
        )
    ):
        return

    with engine.begin() as connection:
        if missing_agent_job_id:
            connection.execute(text("ALTER TABLE study_tasks ADD COLUMN agent_job_id VARCHAR(255)"))
            connection.execute(
                text("CREATE INDEX IF NOT EXISTS ix_study_tasks_agent_job_id ON study_tasks(agent_job_id)")
            )
        if missing_provider:
            connection.execute(text("ALTER TABLE study_tasks ADD COLUMN provider VARCHAR(20)"))
        if missing_summary_point_count:
            connection.execute(
                text("ALTER TABLE study_tasks ADD COLUMN summary_point_count INTEGER NOT NULL DEFAULT 5")
            )
        if missing_quiz_question_count:
            connection.execute(
                text("ALTER TABLE study_tasks ADD COLUMN quiz_question_count INTEGER NOT NULL DEFAULT 6")
            )
        if missing_study_day_count:
            connection.execute(
                text("ALTER TABLE study_tasks ADD COLUMN study_day_count INTEGER NOT NULL DEFAULT 5")
            )
        if missing_requested_image_count:
            connection.execute(
                text("ALTER TABLE study_tasks ADD COLUMN requested_image_count INTEGER NOT NULL DEFAULT 0")
            )


def _seed_default_course(db: Session) -> None:
    existing = db.execute(select(CourseRecord).limit(1)).scalar_one_or_none()
    if existing is not None:
        return

    db.add(
        CourseRecord(
            id=str(uuid4()),
            name="Cloud Computing",
            description="Demo course for the AI study agent workflow.",
            created_at=utc_now(),
        )
    )
    db.commit()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
