CREATE DATABASE IF NOT EXISTS fyp_portal
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE fyp_portal;

CREATE TABLE IF NOT EXISTS students (
  reg_number VARCHAR(30) PRIMARY KEY,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  gender ENUM('Male','Female','Other') NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(30) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS departments (
  department_id INT AUTO_INCREMENT PRIMARY KEY,
  department_name VARCHAR(120) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS academic_options (
  option_code VARCHAR(20) PRIMARY KEY,
  option_name VARCHAR(120) NOT NULL,
  department_id INT NULL,
  CONSTRAINT fk_option_department FOREIGN KEY (department_id)
    REFERENCES departments(department_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS student_options (
  reg_number VARCHAR(30) PRIMARY KEY,
  option_code VARCHAR(20) NOT NULL,
  CONSTRAINT fk_student_option_student FOREIGN KEY (reg_number)
    REFERENCES students(reg_number) ON DELETE CASCADE,
  CONSTRAINT fk_student_option_option FOREIGN KEY (option_code)
    REFERENCES academic_options(option_code)
);

CREATE TABLE IF NOT EXISTS admins (
  admin_id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS supervisors (
  supervisor_id INT AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(30) NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS projects (
  project_id INT AUTO_INCREMENT PRIMARY KEY,
  project_name VARCHAR(200) NOT NULL,
  project_problems TEXT NOT NULL,
  project_solutions TEXT NOT NULL,
  project_abstract TEXT NULL,
  dissertation_path VARCHAR(255) NULL,
  source_code_path VARCHAR(255) NULL,
  option_code VARCHAR(20) NULL,
  reg_number VARCHAR(30) NOT NULL,
  supervisor_id INT NULL,
  status ENUM('Pending','Approved','Rejected','Completed') NOT NULL DEFAULT 'Pending',
  approval_comment TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_project_student FOREIGN KEY (reg_number)
    REFERENCES students(reg_number) ON DELETE CASCADE,
  CONSTRAINT fk_project_option FOREIGN KEY (option_code)
    REFERENCES academic_options(option_code) ON DELETE SET NULL,
  CONSTRAINT fk_project_supervisor FOREIGN KEY (supervisor_id)
    REFERENCES supervisors(supervisor_id) ON DELETE SET NULL,
  INDEX idx_project_status(status),
  INDEX idx_project_student(reg_number)
);

CREATE TABLE IF NOT EXISTS messages (
  message_id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  sender_role ENUM('student','supervisor','admin') NOT NULL,
  sender_id INT NOT NULL,
  message_text TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_message_project FOREIGN KEY (project_id)
    REFERENCES projects(project_id) ON DELETE CASCADE
);

INSERT IGNORE INTO departments (department_name) VALUES
('Information Technology'), ('Electrical and Electronics'), ('Civil Engineering');

INSERT IGNORE INTO academic_options (option_code, option_name, department_id)
SELECT 'IT', 'Information Technology', department_id
FROM departments WHERE department_name = 'Information Technology';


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
