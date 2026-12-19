CREATE TABLE materials (
    id VARCHAR(36) PRIMARY KEY,
    course_id VARCHAR(36) NOT NULL REFERENCES courses(id),
    name VARCHAR(255) NOT NULL,
    version INTEGER NOT NULL,
    digest VARCHAR(64),
    pages JSON NOT NULL,
    UNIQUE(course_id, digest),
    UNIQUE(course_id, name, version)
);
CREATE TABLE task_materials (
    task_id VARCHAR(36) NOT NULL REFERENCES study_tasks(id) ON DELETE CASCADE,
    material_id VARCHAR(36) NOT NULL REFERENCES materials(id),
    PRIMARY KEY(task_id, material_id)
);
