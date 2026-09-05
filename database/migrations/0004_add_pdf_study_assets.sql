-- PostgreSQL migration. SQLite development databases are upgraded during backend startup.
ALTER TABLE study_tasks
ADD COLUMN IF NOT EXISTS requested_image_count INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS study_assets (
    id VARCHAR(36) PRIMARY KEY,
    task_id VARCHAR(36) NOT NULL REFERENCES study_tasks(id),
    page_number INTEGER NOT NULL,
    storage_key VARCHAR(500) NOT NULL UNIQUE,
    media_type VARCHAR(80) NOT NULL,
    width INTEGER NOT NULL,
    height INTEGER NOT NULL,
    byte_size INTEGER NOT NULL,
    nearby_text TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_study_assets_task_id ON study_assets(task_id);
