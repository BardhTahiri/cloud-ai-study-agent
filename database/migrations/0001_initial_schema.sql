-- Initial schema for the Cloud AI Study Agent MVP.
-- SQLite is the default local database. PostgreSQL can use the same logical model.

CREATE TABLE IF NOT EXISTS courses (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    description VARCHAR(500) NOT NULL DEFAULT '',
    created_at TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS study_tasks (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    course_id VARCHAR(36),
    prompt TEXT NOT NULL DEFAULT '',
    provider VARCHAR(20),
    summary_point_count INTEGER NOT NULL DEFAULT 5,
    quiz_question_count INTEGER NOT NULL DEFAULT 6,
    study_day_count INTEGER NOT NULL DEFAULT 5,
    requested_image_count INTEGER NOT NULL DEFAULT 0,
    source_type VARCHAR(30) NOT NULL,
    source_name VARCHAR(255),
    material_text TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    progress INTEGER NOT NULL DEFAULT 0,
    agent_job_id VARCHAR(255),
    result JSON,
    error TEXT,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    FOREIGN KEY (course_id) REFERENCES courses(id)
);

CREATE TABLE IF NOT EXISTS study_assets (
    id VARCHAR(36) PRIMARY KEY,
    task_id VARCHAR(36) NOT NULL,
    page_number INTEGER NOT NULL,
    storage_key VARCHAR(500) NOT NULL UNIQUE,
    media_type VARCHAR(80) NOT NULL,
    width INTEGER NOT NULL,
    height INTEGER NOT NULL,
    byte_size INTEGER NOT NULL,
    nearby_text TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP NOT NULL,
    FOREIGN KEY (task_id) REFERENCES study_tasks(id)
);

CREATE INDEX IF NOT EXISTS ix_courses_created_at ON courses(created_at);
CREATE INDEX IF NOT EXISTS ix_study_tasks_course_id ON study_tasks(course_id);
CREATE INDEX IF NOT EXISTS ix_study_tasks_status ON study_tasks(status);
CREATE INDEX IF NOT EXISTS ix_study_tasks_agent_job_id ON study_tasks(agent_job_id);
CREATE INDEX IF NOT EXISTS ix_study_tasks_created_at ON study_tasks(created_at);
CREATE INDEX IF NOT EXISTS ix_study_assets_task_id ON study_assets(task_id);
