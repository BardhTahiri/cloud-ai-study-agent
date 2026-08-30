-- PostgreSQL migration. SQLite development databases are upgraded during backend startup.
ALTER TABLE study_tasks
ADD COLUMN IF NOT EXISTS provider VARCHAR(20);
