-- ====================================================================
-- HRMS Portal - Complete Database Setup & Seed Script for MySQL Workbench
-- File: d:\intern\database\schema.sql
-- ====================================================================

-- 1. Create and Select Database
CREATE DATABASE IF NOT EXISTS `hrms_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `hrms_db`;

-- Disable foreign key checks during initial table setup
SET FOREIGN_KEY_CHECKS = 0;

-- 2. Drop existing tables if re-initializing
DROP TABLE IF EXISTS `notifications`;
DROP TABLE IF EXISTS `approvals`;
DROP TABLE IF EXISTS `work_logs`;
DROP TABLE IF EXISTS `projects`;
DROP TABLE IF EXISTS `users`;

SET FOREIGN_KEY_CHECKS = 1;

-- 3. Users Table
CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `employee_code` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('employee', 'manager', 'hr_admin') NOT NULL DEFAULT 'employee',
  `department` VARCHAR(100) NOT NULL DEFAULT 'Engineering',
  `manager_id` INT NULL,
  `account_status` ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_users_role` (`role`),
  INDEX `idx_users_manager` (`manager_id`),
  INDEX `idx_users_status` (`account_status`),
  CONSTRAINT `fk_users_manager` FOREIGN KEY (`manager_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 4. Projects Table
CREATE TABLE `projects` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `project_name` VARCHAR(150) NOT NULL UNIQUE,
  `project_description` TEXT NULL,
  `status` ENUM('active', 'completed', 'on_hold') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 5. Work Logs Table
CREATE TABLE `work_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `employee_id` INT NOT NULL,
  `project_id` INT NOT NULL,
  `work_date` DATE NOT NULL,
  `task_title` VARCHAR(255) NOT NULL,
  `task_category` ENUM('Development', 'Testing', 'Bug Fixing', 'Meeting', 'Documentation', 'Research', 'Other') NOT NULL,
  `description` TEXT NOT NULL,
  `hours_worked` DECIMAL(4, 2) NOT NULL,
  `work_status` ENUM('Not Started', 'In Progress', 'Completed') NOT NULL DEFAULT 'Completed',
  `approval_status` ENUM('Draft', 'Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Draft',
  `rejection_reason` TEXT NULL,
  `remarks` TEXT NULL,
  `submitted_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_worklogs_employee` (`employee_id`),
  INDEX `idx_worklogs_project` (`project_id`),
  INDEX `idx_worklogs_date` (`work_date`),
  INDEX `idx_worklogs_status` (`approval_status`),
  CONSTRAINT `fk_worklogs_employee` FOREIGN KEY (`employee_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_worklogs_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 6. Approvals Table (Audit Trail)
CREATE TABLE `approvals` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `work_log_id` INT NOT NULL,
  `manager_id` INT NOT NULL,
  `decision` ENUM('Approved', 'Rejected') NOT NULL,
  `comments` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_approvals_log` (`work_log_id`),
  INDEX `idx_approvals_manager` (`manager_id`),
  CONSTRAINT `fk_approvals_worklog` FOREIGN KEY (`work_log_id`) REFERENCES `work_logs` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_approvals_manager` FOREIGN KEY (`manager_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 7. Notifications Table
CREATE TABLE `notifications` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `message` TEXT NOT NULL,
  `notification_type` VARCHAR(50) NOT NULL DEFAULT 'info',
  `is_read` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_notifications_user` (`user_id`),
  INDEX `idx_notifications_read` (`is_read`),
  CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ====================================================================
-- SEED DATA (Default password for all users: password123)
-- Bcrypt Hash: $2a$10$6YGgvB4N.DtjOsGP9kUB0utpPSHFj11ZbET2z.ph4eyDr/wZL9yqa
-- ====================================================================

-- Insert HR Administrator
INSERT INTO `users` (`id`, `employee_code`, `name`, `email`, `password`, `role`, `department`, `manager_id`, `account_status`) VALUES
(1, 'HR001', 'Sarah Jenkins', 'hr@hrms.com', '$2a$10$6YGgvB4N.DtjOsGP9kUB0utpPSHFj11ZbET2z.ph4eyDr/wZL9yqa', 'hr_admin', 'Human Resources', NULL, 'active');

-- Insert Managers
INSERT INTO `users` (`id`, `employee_code`, `name`, `email`, `password`, `role`, `department`, `manager_id`, `account_status`) VALUES
(2, 'MGR001', 'Marcus Vance', 'manager@hrms.com', '$2a$10$6YGgvB4N.DtjOsGP9kUB0utpPSHFj11ZbET2z.ph4eyDr/wZL9yqa', 'manager', 'Engineering', NULL, 'active'),
(3, 'MGR002', 'Elena Rostova', 'manager2@hrms.com', '$2a$10$6YGgvB4N.DtjOsGP9kUB0utpPSHFj11ZbET2z.ph4eyDr/wZL9yqa', 'manager', 'Quality Assurance', NULL, 'active');

-- Insert Employees (Assigned to Managers)
INSERT INTO `users` (`id`, `employee_code`, `name`, `email`, `password`, `role`, `department`, `manager_id`, `account_status`) VALUES
(4, 'EMP001', 'Alex Rivera', 'employee@hrms.com', '$2a$10$6YGgvB4N.DtjOsGP9kUB0utpPSHFj11ZbET2z.ph4eyDr/wZL9yqa', 'employee', 'Engineering', 2, 'active'),
(5, 'EMP002', 'Jane Doe', 'jane@hrms.com', '$2a$10$6YGgvB4N.DtjOsGP9kUB0utpPSHFj11ZbET2z.ph4eyDr/wZL9yqa', 'employee', 'Engineering', 2, 'active'),
(6, 'EMP003', 'David Kim', 'david@hrms.com', '$2a$10$6YGgvB4N.DtjOsGP9kUB0utpPSHFj11ZbET2z.ph4eyDr/wZL9yqa', 'employee', 'Quality Assurance', 3, 'active');

-- Insert Projects
INSERT INTO `projects` (`id`, `project_name`, `project_description`, `status`) VALUES
(1, 'Alpha Core Portal', 'Enterprise HR & workforce management web portal and internal microservices', 'active'),
(2, 'Cloud Migration Initiative', 'AWS cloud infrastructure migration and Kubernetes container orchestration', 'active'),
(3, 'Mobile Banking App', 'Next-generation Android and iOS mobile banking app with biometric authentication', 'active'),
(4, 'Security & Compliance Audit', 'SOC-2 and ISO-27001 annual security compliance review and bug remediation', 'active'),
(5, 'Internal Analytics Hub', 'Executive business intelligence dashboards and operational data pipelines', 'active');

-- Insert Sample Work Logs across dates
INSERT INTO `work_logs` (`id`, `employee_id`, `project_id`, `work_date`, `task_title`, `task_category`, `description`, `hours_worked`, `work_status`, `approval_status`, `rejection_reason`, `remarks`, `submitted_at`) VALUES
(1, 4, 1, DATE_SUB(CURRENT_DATE(), INTERVAL 3 DAY), 'Authentication Flow & JWT Refresh Tokens', 'Development', 'Implemented stateless JWT authentication with secure HTTP-only cookies and bcrypt password hashing.', 7.50, 'Completed', 'Approved', NULL, 'Ready for code review', DATE_SUB(NOW(), INTERVAL 3 DAY)),
(2, 4, 1, DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY), 'Database Schema Optimization & Foreign Keys', 'Development', 'Configured InnoDB foreign key relationships, indexes, and parameterized query handlers.', 8.00, 'Completed', 'Approved', NULL, 'All migrations applied', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(3, 4, 1, DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY), 'Manager Approval Workflow Backend APIs', 'Development', 'Developed RESTful endpoints for managers to review, approve, and reject timesheets with mandatory reasons.', 6.50, 'Completed', 'Pending', NULL, 'Awaiting manager review', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(4, 4, 1, DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY), 'API Documentation & Swagger Setup', 'Documentation', 'Drafted initial documentation for API endpoints.', 4.00, 'In Progress', 'Rejected', 'Please provide detailed endpoint parameters and response schemas before submitting for approval.', 'Initial draft', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(5, 4, 1, CURRENT_DATE(), 'Frontend Dashboard Widgets & Responsive Layout', 'Development', 'Building statistics summary cards, recent activities feed, and weekly hours chart.', 5.00, 'In Progress', 'Draft', NULL, 'Work in progress draft', NULL),
(6, 5, 2, DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY), 'Kubernetes Ingress Controller Configuration', 'Development', 'Configured NGINX ingress controller with SSL termination and cert-manager on staging cluster.', 7.00, 'Completed', 'Pending', NULL, 'Cluster tested', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(7, 5, 2, DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY), 'Docker Image Optimization & Multi-stage Builds', 'Development', 'Reduced base image sizes by 65% using alpine and multi-stage build layers.', 8.00, 'Completed', 'Approved', NULL, 'Production ready', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(8, 6, 3, DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY), 'Automated Cypress E2E Regression Suite', 'Testing', 'Authored end-to-end Cypress test scenarios covering user login, draft saving, and manager approval gates.', 7.50, 'Completed', 'Pending', NULL, 'All tests passing locally', DATE_SUB(NOW(), INTERVAL 1 DAY));

-- Insert Historical Approvals
INSERT INTO `approvals` (`work_log_id`, `manager_id`, `decision`, `comments`, `created_at`) VALUES
(1, 2, 'Approved', 'Great work on secure token validation and modular architecture.', DATE_SUB(NOW(), INTERVAL 3 DAY)),
(2, 2, 'Approved', 'Database relationships look solid and well-indexed.', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(4, 2, 'Rejected', 'Please provide detailed endpoint parameters and response schemas before submitting for approval.', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(7, 2, 'Approved', 'Excellent reduction in deployment build times.', DATE_SUB(NOW(), INTERVAL 2 DAY));

-- Insert Notifications
INSERT INTO `notifications` (`user_id`, `message`, `notification_type`, `is_read`, `created_at`) VALUES
(4, 'Welcome to the HRMS Daily Work Log Portal! You can now log your daily activities.', 'info', 1, DATE_SUB(NOW(), INTERVAL 3 DAY)),
(4, 'Your work log "Authentication Flow & JWT Refresh Tokens" has been approved by Marcus Vance.', 'approval_granted', 0, DATE_SUB(NOW(), INTERVAL 3 DAY)),
(4, 'Your work log "API Documentation & Swagger Setup" was rejected by Marcus Vance. Reason: Please provide detailed endpoint parameters and response schemas.', 'approval_rejected', 0, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 'New work log submitted by Alex Rivera awaiting your approval.', 'approval_request', 0, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 'New work log submitted by Jane Doe awaiting your approval.', 'approval_request', 0, DATE_SUB(NOW(), INTERVAL 1 DAY));

-- ====================================================================
-- Verification Queries (Optional check)
-- ====================================================================
SELECT 'Users Count:' AS info, COUNT(*) AS total FROM users
UNION ALL
SELECT 'Projects Count:', COUNT(*) FROM projects
UNION ALL
SELECT 'Work Logs Count:', COUNT(*) FROM work_logs
UNION ALL
SELECT 'Approvals Count:', COUNT(*) FROM approvals
UNION ALL
SELECT 'Notifications Count:', COUNT(*) FROM notifications;
