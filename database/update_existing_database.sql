-- Run this migration ONLY if you already imported the earlier FYP Portal schema.
-- Select the fyp_portal database in phpMyAdmin before running this file.
USE fyp_portal;

-- Adds the password column required for supervisor login.
ALTER TABLE supervisors ADD COLUMN password_hash VARCHAR(255) NULL;

CREATE TABLE IF NOT EXISTS project_files (
  file_id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  uploaded_by_role ENUM('supervisor','student') NOT NULL,
  uploaded_by_id VARCHAR(150) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL,
  description VARCHAR(500) NULL,
  mime_type VARCHAR(150) NOT NULL,
  file_size BIGINT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_project_file_project FOREIGN KEY (project_id) REFERENCES projects(project_id) ON DELETE CASCADE,
  INDEX idx_project_files_project(project_id)
);

CREATE TABLE IF NOT EXISTS project_feedback (
  feedback_id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  supervisor_id INT NOT NULL,
  feedback_text TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_feedback_project FOREIGN KEY (project_id) REFERENCES projects(project_id) ON DELETE CASCADE,
  CONSTRAINT fk_feedback_supervisor FOREIGN KEY (supervisor_id) REFERENCES supervisors(supervisor_id) ON DELETE CASCADE
);
