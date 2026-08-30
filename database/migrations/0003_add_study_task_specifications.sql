-- PostgreSQL migration. SQLite development databases are upgraded during backend startup.
ALTER TABLE study_tasks
ADD COLUMN IF NOT EXISTS summary_point_count INTEGER NOT NULL DEFAULT 5;

ALTER TABLE study_tasks
ADD COLUMN IF NOT EXISTS quiz_question_count INTEGER NOT NULL DEFAULT 6;

ALTER TABLE study_tasks
ADD COLUMN IF NOT EXISTS study_day_count INTEGER NOT NULL DEFAULT 5;
