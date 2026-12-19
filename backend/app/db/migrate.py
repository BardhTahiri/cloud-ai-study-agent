"""Transactional, append-only PostgreSQL upgrades, including pre-ledger installs."""

import hashlib
import os
from pathlib import Path

from sqlalchemy import create_engine, inspect, text
from psycopg import sql

from backend.app.db.models import Base
from backend.app.db.session import _normalize_database_url
from backend.app.core.config import settings


def migrate() -> None:
    engine = create_engine(_normalize_database_url(settings.database_url))
    if engine.dialect.name != "postgresql":
        raise RuntimeError("Set DATABASE_URL to the PostgreSQL migration database")
    with engine.begin() as conn:
        conn.execute(text("SELECT pg_advisory_xact_lock(419402)"))
        conn.execute(
            text(
                "CREATE TABLE IF NOT EXISTS schema_history (name text PRIMARY KEY, digest text NOT NULL)"
            )
        )
        applied = dict(
            conn.execute(text("SELECT name, digest FROM schema_history")).tuples().all()
        )
        files = sorted(Path("database/migrations").glob("*.sql"))
        for i, path in enumerate(files, 1):
            if not path.name.startswith(f"{i:04}_"):
                raise RuntimeError("Non-contiguous SQL history")
            source = path.read_text(encoding="utf8")
            digest = hashlib.sha256(source.encode()).hexdigest()
            if path.name in applied:
                if applied.pop(path.name) != digest:
                    raise RuntimeError(f"Migration changed: {path.name}")
                continue
            conn.exec_driver_sql(source)
            conn.execute(
                text("INSERT INTO schema_history VALUES (:name,:digest)"),
                dict(name=path.name, digest=digest),
            )
        if applied:
            raise RuntimeError("Database is ahead of this build")
        for table in Base.metadata.sorted_tables:
            columns = {c["name"] for c in inspect(conn).get_columns(table.name)}
            if columns != set(table.columns.keys()):
                raise RuntimeError(f"Schema drift in {table.name}")
        if password := os.getenv("APP_DB_PASSWORD"):
            driver = conn.connection.driver_connection
            assert driver is not None
            with driver.cursor() as cursor:
                if not conn.scalar(
                    text("SELECT 1 FROM pg_roles WHERE rolname='study_runtime'")
                ):
                    cursor.execute("CREATE ROLE study_runtime LOGIN")
                cursor.execute(
                    sql.SQL("ALTER ROLE study_runtime PASSWORD {}").format(
                        sql.Literal(password)
                    )
                )
                cursor.execute(
                    sql.SQL(
                        "GRANT SELECT, INSERT, UPDATE, DELETE ON {} TO study_runtime"
                    ).format(
                        sql.SQL(", ").join(map(sql.Identifier, Base.metadata.tables))
                    )
                )
                cursor.execute("GRANT SELECT ON schema_history TO study_runtime")


if __name__ == "__main__":
    migrate()
