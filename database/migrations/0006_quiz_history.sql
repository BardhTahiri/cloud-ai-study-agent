CREATE TABLE quiz_attempts (
    task_id VARCHAR(36) NOT NULL REFERENCES study_tasks(id) ON DELETE CASCADE,
    number INTEGER NOT NULL CHECK (number > 0),
    student_id VARCHAR(36) NOT NULL REFERENCES users(id),
    started_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (task_id, number)
);
CREATE INDEX ix_quiz_attempts_student_id ON quiz_attempts(student_id);
CREATE TABLE quiz_answers (
    task_id VARCHAR(36) NOT NULL,
    number INTEGER NOT NULL,
    question_id VARCHAR(64) NOT NULL,
    topic TEXT NOT NULL,
    selection INTEGER NOT NULL CHECK (selection >= 0),
    correct BOOLEAN NOT NULL,
    answered_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (task_id, number, question_id),
    FOREIGN KEY (task_id, number) REFERENCES quiz_attempts(task_id, number) ON DELETE CASCADE
);
CREATE INDEX ix_quiz_answers_answered_at ON quiz_answers(answered_at);
