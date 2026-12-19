ALTER TABLE study_tasks ADD COLUMN output_language VARCHAR(2) NOT NULL DEFAULT 'en' CHECK (output_language IN ('sq','en'));
