const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config({ path: __dirname + '/../.env' });

async function initDB() {
  console.log('[DB-Init] Starting database initialization...');

  const rootConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    multipleStatements: true
  };

  let connection;
  try {
    connection = await mysql.createConnection(rootConfig);
    const dbName = process.env.DB_NAME || 'hrms_db';

    // 1. Create Database
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    console.log(`[DB-Init] Database "${dbName}" verified.`);

    await connection.query(`USE \`${dbName}\`;`);

    // 2. Create Tables
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_code VARCHAR(50) NOT NULL UNIQUE,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        role ENUM('employee', 'manager', 'hr_admin') NOT NULL DEFAULT 'employee',
        department VARCHAR(100) NOT NULL DEFAULT 'Engineering',
        manager_id INT NULL,
        account_status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_users_role (role),
        INDEX idx_users_manager (manager_id),
        INDEX idx_users_status (account_status),
        CONSTRAINT fk_users_manager FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB;

      CREATE TABLE IF NOT EXISTS projects (
        id INT AUTO_INCREMENT PRIMARY KEY,
        project_name VARCHAR(150) NOT NULL UNIQUE,
        project_description TEXT NULL,
        status ENUM('active', 'completed', 'on_hold') NOT NULL DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;

      CREATE TABLE IF NOT EXISTS work_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id INT NOT NULL,
        project_id INT NOT NULL,
        work_date DATE NOT NULL,
        task_title VARCHAR(255) NOT NULL,
        task_category ENUM('Development', 'Testing', 'Bug Fixing', 'Meeting', 'Documentation', 'Research', 'Other') NOT NULL,
        description TEXT NOT NULL,
        hours_worked DECIMAL(4, 2) NOT NULL,
        work_status ENUM('Not Started', 'In Progress', 'Completed') NOT NULL DEFAULT 'Completed',
        approval_status ENUM('Draft', 'Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Draft',
        rejection_reason TEXT NULL,
        remarks TEXT NULL,
        submitted_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_worklogs_employee (employee_id),
        INDEX idx_worklogs_project (project_id),
        INDEX idx_worklogs_date (work_date),
        INDEX idx_worklogs_status (approval_status),
        CONSTRAINT fk_worklogs_employee FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_worklogs_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE RESTRICT
      ) ENGINE=InnoDB;

      CREATE TABLE IF NOT EXISTS approvals (
        id INT AUTO_INCREMENT PRIMARY KEY,
        work_log_id INT NOT NULL,
        manager_id INT NOT NULL,
        decision ENUM('Approved', 'Rejected') NOT NULL,
        comments TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_approvals_log (work_log_id),
        INDEX idx_approvals_manager (manager_id),
        CONSTRAINT fk_approvals_worklog FOREIGN KEY (work_log_id) REFERENCES work_logs(id) ON DELETE CASCADE,
        CONSTRAINT fk_approvals_manager FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE RESTRICT
      ) ENGINE=InnoDB;

      CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        message TEXT NOT NULL,
        notification_type VARCHAR(50) NOT NULL DEFAULT 'info',
        is_read BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_notifications_user (user_id),
        INDEX idx_notifications_read (is_read),
        CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);
    console.log('[DB-Init] Database tables created or verified successfully.');

    // 3. Seed Users if not present
    const [existingUsers] = await connection.query('SELECT COUNT(*) as count FROM users');
    if (existingUsers[0].count === 0) {
      console.log('[DB-Init] Seeding initial users...');
      const defaultPasswordHash = await bcrypt.hash('password123', 10);

      // HR Admin
      await connection.query(`
        INSERT INTO users (employee_code, name, email, password, role, department, account_status)
        VALUES ('HR001', 'Sarah Jenkins', 'hr@hrms.com', ?, 'hr_admin', 'Human Resources', 'active')
      `, [defaultPasswordHash]);

      // Managers
      const [mgr1Result] = await connection.query(`
        INSERT INTO users (employee_code, name, email, password, role, department, account_status)
        VALUES ('MGR001', 'Marcus Vance', 'manager@hrms.com', ?, 'manager', 'Engineering', 'active')
      `, [defaultPasswordHash]);
      const mgr1Id = mgr1Result.insertId;

      const [mgr2Result] = await connection.query(`
        INSERT INTO users (employee_code, name, email, password, role, department, account_status)
        VALUES ('MGR002', 'Elena Rostova', 'manager2@hrms.com', ?, 'manager', 'Quality Assurance', 'active')
      `, [defaultPasswordHash]);
      const mgr2Id = mgr2Result.insertId;

      // Employees
      const [emp1Result] = await connection.query(`
        INSERT INTO users (employee_code, name, email, password, role, department, manager_id, account_status)
        VALUES ('EMP001', 'Alex Rivera', 'employee@hrms.com', ?, 'employee', 'Engineering', ?, 'active')
      `, [defaultPasswordHash, mgr1Id]);
      const emp1Id = emp1Result.insertId;

      const [emp2Result] = await connection.query(`
        INSERT INTO users (employee_code, name, email, password, role, department, manager_id, account_status)
        VALUES ('EMP002', 'Jane Doe', 'jane@hrms.com', ?, 'employee', 'Engineering', ?, 'active')
      `, [defaultPasswordHash, mgr1Id]);
      const emp2Id = emp2Result.insertId;

      const [emp3Result] = await connection.query(`
        INSERT INTO users (employee_code, name, email, password, role, department, manager_id, account_status)
        VALUES ('EMP003', 'David Kim', 'david@hrms.com', ?, 'employee', 'Quality Assurance', ?, 'active')
      `, [defaultPasswordHash, mgr2Id]);
      const emp3Id = emp3Result.insertId;

      console.log('[DB-Init] Default users seeded.');

      // 4. Seed Projects
      console.log('[DB-Init] Seeding initial projects...');
      await connection.query(`
        INSERT INTO projects (project_name, project_description, status) VALUES
        ('Alpha Core Portal', 'Enterprise HR & workforce management web portal and internal microservices', 'active'),
        ('Cloud Migration Initiative', 'AWS cloud infrastructure migration and Kubernetes container orchestration', 'active'),
        ('Mobile Banking App', 'Next-generation Android and iOS mobile banking app with biometric authentication', 'active'),
        ('Security & Compliance Audit', 'SOC-2 and ISO-27001 annual security compliance review and bug remediation', 'active'),
        ('Internal Analytics Hub', 'Executive business intelligence dashboards and operational data pipelines', 'active');
      `);

      const [projects] = await connection.query('SELECT id, project_name FROM projects');
      const p1 = projects[0].id;
      const p2 = projects[1].id;
      const p3 = projects[2].id;
      const p4 = projects[3].id;

      // 5. Seed Work Logs & Approvals with realistic real dates
      console.log('[DB-Init] Seeding realistic sample work logs & approvals...');
      const today = new Date();
      const formatDate = (offsetDays) => {
        const d = new Date(today);
        d.setDate(d.getDate() - offsetDays);
        return d.toISOString().split('T')[0];
      };

      // Work Log 1: Approved (Alex Rivera)
      const [wl1] = await connection.query(`
        INSERT INTO work_logs (employee_id, project_id, work_date, task_title, task_category, description, hours_worked, work_status, approval_status, remarks, submitted_at)
        VALUES (?, ?, ?, 'Authentication Flow & JWT Refresh Tokens', 'Development', 'Implemented stateless JWT authentication with secure HTTP-only cookies and bcrypt password hashing.', 7.5, 'Completed', 'Approved', 'Ready for code review', NOW() - INTERVAL 3 DAY)
      `, [emp1Id, p1, formatDate(3)]);

      await connection.query(`
        INSERT INTO approvals (work_log_id, manager_id, decision, comments)
        VALUES (?, ?, 'Approved', 'Great work on secure token validation and modular architecture.')
      `, [wl1.insertId, mgr1Id]);

      // Work Log 2: Approved (Alex Rivera)
      const [wl2] = await connection.query(`
        INSERT INTO work_logs (employee_id, project_id, work_date, task_title, task_category, description, hours_worked, work_status, approval_status, remarks, submitted_at)
        VALUES (?, ?, ?, 'Database Schema Optimization & Foreign Keys', 'Development', 'Configured InnoDB foreign key relationships, indexes, and parameterized query handlers.', 8.0, 'Completed', 'Approved', 'All migrations applied', NOW() - INTERVAL 2 DAY)
      `, [emp1Id, p1, formatDate(2)]);

      await connection.query(`
        INSERT INTO approvals (work_log_id, manager_id, decision, comments)
        VALUES (?, ?, 'Approved', 'Database relationships look solid and well-indexed.')
      `, [wl2.insertId, mgr1Id]);

      // Work Log 3: Pending (Alex Rivera)
      await connection.query(`
        INSERT INTO work_logs (employee_id, project_id, work_date, task_title, task_category, description, hours_worked, work_status, approval_status, remarks, submitted_at)
        VALUES (?, ?, ?, 'Manager Approval Workflow Backend APIs', 'Development', 'Developed RESTful endpoints for managers to review, approve, and reject timesheets with mandatory reasons.', 6.5, 'Completed', 'Pending', 'Awaiting manager review', NOW() - INTERVAL 1 DAY)
      `, [emp1Id, p1, formatDate(1)]);

      // Work Log 4: Rejected (Alex Rivera)
      const [wl4] = await connection.query(`
        INSERT INTO work_logs (employee_id, project_id, work_date, task_title, task_category, description, hours_worked, work_status, approval_status, rejection_reason, remarks, submitted_at)
        VALUES (?, ?, ?, 'API Documentation & Swagger Setup', 'Documentation', 'Drafted initial documentation for API endpoints.', 4.0, 'In Progress', 'Rejected', 'Please provide detailed endpoint parameters and response schemas before submitting for approval.', 'Initial draft', NOW() - INTERVAL 1 DAY)
      `, [emp1Id, p1, formatDate(1)]);

      await connection.query(`
        INSERT INTO approvals (work_log_id, manager_id, decision, comments)
        VALUES (?, ?, 'Rejected', 'Please provide detailed endpoint parameters and response schemas before submitting for approval.')
      `, [wl4.insertId, mgr1Id]);

      // Work Log 5: Draft (Alex Rivera)
      await connection.query(`
        INSERT INTO work_logs (employee_id, project_id, work_date, task_title, task_category, description, hours_worked, work_status, approval_status, remarks)
        VALUES (?, ?, ?, 'Frontend Dashboard Widgets & Responsive Layout', 'Development', 'Building statistics summary cards, recent activities feed, and weekly hours chart.', 5.0, 'In Progress', 'Draft', 'Work in progress draft')
      `, [emp1Id, p1, formatDate(0)]);

      // Work Log 6: Pending (Jane Doe)
      await connection.query(`
        INSERT INTO work_logs (employee_id, project_id, work_date, task_title, task_category, description, hours_worked, work_status, approval_status, remarks, submitted_at)
        VALUES (?, ?, ?, 'Kubernetes Ingress Controller Configuration', 'Development', 'Configured NGINX ingress controller with SSL termination and cert-manager on staging cluster.', 7.0, 'Completed', 'Pending', 'Cluster tested', NOW() - INTERVAL 1 DAY)
      `, [emp2Id, p2, formatDate(1)]);

      // Work Log 7: Approved (Jane Doe)
      const [wl7] = await connection.query(`
        INSERT INTO work_logs (employee_id, project_id, work_date, task_title, task_category, description, hours_worked, work_status, approval_status, remarks, submitted_at)
        VALUES (?, ?, ?, 'Docker Image Optimization & Multi-stage Builds', 'Development', 'Reduced base image sizes by 65% using alpine and multi-stage build layers.', 8.0, 'Completed', 'Approved', 'Production ready', NOW() - INTERVAL 2 DAY)
      `, [emp2Id, p2, formatDate(2)]);

      await connection.query(`
        INSERT INTO approvals (work_log_id, manager_id, decision, comments)
        VALUES (?, ?, 'Approved', 'Excellent reduction in deployment build times.')
      `, [wl7.insertId, mgr1Id]);

      // Work Log 8: Pending (David Kim)
      await connection.query(`
        INSERT INTO work_logs (employee_id, project_id, work_date, task_title, task_category, description, hours_worked, work_status, approval_status, remarks, submitted_at)
        VALUES (?, ?, ?, 'Automated Cypress E2E Regression Suite', 'Testing', 'Authored end-to-end Cypress test scenarios covering user login, draft saving, and manager approval gates.', 7.5, 'Completed', 'Pending', 'All tests passing locally', NOW() - INTERVAL 1 DAY)
      `, [emp3Id, p3, formatDate(1)]);

      // 6. Seed Notifications
      console.log('[DB-Init] Seeding notifications...');
      await connection.query(`
        INSERT INTO notifications (user_id, message, notification_type, is_read) VALUES
        (?, 'Welcome to the HRMS Daily Work Log Portal! You can now log your daily activities.', 'info', true),
        (?, 'Your work log "Authentication Flow & JWT Refresh Tokens" has been approved by Marcus Vance.', 'success', false),
        (?, 'Your work log "API Documentation & Swagger Setup" was rejected. Reason: Please provide detailed endpoint parameters.', 'warning', false),
        (?, 'New work log submitted by Alex Rivera awaiting your approval.', 'info', false),
        (?, 'New work log submitted by Jane Doe awaiting your approval.', 'info', false);
      `, [emp1Id, emp1Id, emp1Id, mgr1Id, mgr1Id]);

      console.log('[DB-Init] Database seeded successfully with realistic data!');
    } else {
      console.log('[DB-Init] Existing data found, skipping seeding.');
    }

    console.log('[DB-Init] Initialization complete.');
  } catch (error) {
    console.error('[DB-Init] Error during database initialization:', error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

if (require.main === module) {
  initDB().then(() => {
    console.log('[DB-Init] Finished successfully.');
    process.exit(0);
  });
}

module.exports = initDB;
