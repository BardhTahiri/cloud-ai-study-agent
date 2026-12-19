-- Existing courses and packages remain unowned and are never assigned to a new account.
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    name VARCHAR(80) NOT NULL,
    password_salt VARCHAR(32) NOT NULL,
    password_hash VARCHAR(128) NOT NULL
);
CREATE TABLE IF NOT EXISTS auth_sessions (
    token_hash VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_auth_sessions_user_id ON auth_sessions(user_id);
ALTER TABLE courses ADD COLUMN IF NOT EXISTS owner_id VARCHAR(36) REFERENCES users(id);
ALTER TABLE study_tasks ADD COLUMN IF NOT EXISTS owner_id VARCHAR(36) REFERENCES users(id);
CREATE INDEX IF NOT EXISTS ix_courses_owner_id ON courses(owner_id);
CREATE INDEX IF NOT EXISTS ix_study_tasks_owner_id ON study_tasks(owner_id);

CREATE TABLE IF NOT EXISTS auth_attempts (
    id VARCHAR(36) PRIMARY KEY,
    client_hash VARCHAR(64) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_auth_attempts_client_hash ON auth_attempts(client_hash);
CREATE INDEX IF NOT EXISTS ix_auth_attempts_created_at ON auth_attempts(created_at);
