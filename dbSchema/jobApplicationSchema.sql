-- Schema for applicant data flow used by createApplicant() in services/applicantServices.js
-- MySQL 8+

CREATE DATABASE IF NOT EXISTS form_config;
USE form_config;

CREATE TABLE IF NOT EXISTS applicant_details (
  applicant_id INT PRIMARY KEY AUTO_INCREMENT,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  designation VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone_number VARCHAR(20) NOT NULL,
  gender VARCHAR(20) NOT NULL,
  relationship_status VARCHAR(30) NOT NULL,
  date_of_birth DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_applicant_email (email)
);

    CREATE TABLE IF NOT EXISTS applicant_addresses (
    address_id INT PRIMARY KEY AUTO_INCREMENT,
    applicant_id INT NOT NULL,
    address_1 VARCHAR(255) NOT NULL,
    address_2 VARCHAR(255) NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    zip_code VARCHAR(15) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_addresses_applicant
        FOREIGN KEY (applicant_id)
        REFERENCES applicant_details(applicant_id)
        ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS education_records (
  education_id INT PRIMARY KEY AUTO_INCREMENT,
  applicant_id INT NOT NULL,
  course_name VARCHAR(150) NOT NULL,
  passing_year YEAR NOT NULL,
  board_university VARCHAR(150) NOT NULL,
  result_percentage DECIMAL(5,2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_education_applicant
    FOREIGN KEY (applicant_id)
    REFERENCES applicant_details(applicant_id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS work_experiences (
  work_exp_id INT PRIMARY KEY AUTO_INCREMENT,
  applicant_id INT NOT NULL,
  company_name VARCHAR(150) NOT NULL,
  designation VARCHAR(150) NOT NULL,
  from_date DATE NOT NULL,
  to_date DATE NOT NULL,
  package DECIMAL(10,2) NOT NULL,
  leaving_reason VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_workexp_applicant
    FOREIGN KEY (applicant_id)
    REFERENCES applicant_details(applicant_id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS languages_known (
  language_id INT PRIMARY KEY AUTO_INCREMENT,
  applicant_id INT NOT NULL,
  language_name VARCHAR(100) NOT NULL,
  can_read TINYINT(1) NOT NULL DEFAULT 0,
  can_write TINYINT(1) NOT NULL DEFAULT 0,
  can_speak TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_languages_applicant
    FOREIGN KEY (applicant_id)
    REFERENCES applicant_details(applicant_id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS technologies_known (
  technology_id INT PRIMARY KEY AUTO_INCREMENT,
  applicant_id INT NOT NULL,
  tech_name VARCHAR(120) NOT NULL,
  proficiency_level ENUM('beginner', 'intermediate', 'advanced') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_technologies_applicant
    FOREIGN KEY (applicant_id)
    REFERENCES applicant_details(applicant_id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS applicant_preferences (
  preference_id INT PRIMARY KEY AUTO_INCREMENT,
  applicant_id INT NOT NULL,
  pref_location_1 VARCHAR(100) NOT NULL,
  pref_location_2 VARCHAR(100) NULL,
  pref_location_3 VARCHAR(100) NULL,
  notice_period_days INT NOT NULL,
  expected_ctc DECIMAL(12,2) NOT NULL,
  current_ctc DECIMAL(12,2) NOT NULL,
  department VARCHAR(120) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_preferences_applicant
    FOREIGN KEY (applicant_id)
    REFERENCES applicant_details(applicant_id)
    ON DELETE CASCADE
);

-- Helpful indexes for common reporting/filtering
CREATE INDEX idx_applicant_phone ON applicant_details(phone_number);
CREATE INDEX idx_education_applicant ON education_records(applicant_id);
CREATE INDEX idx_workexp_applicant ON work_experiences(applicant_id);
CREATE INDEX idx_languages_applicant ON languages_known(applicant_id);
CREATE INDEX idx_technologies_applicant ON technologies_known(applicant_id);
CREATE INDEX idx_preferences_applicant ON applicant_preferences(applicant_id);
