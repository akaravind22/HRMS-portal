const pool = require('../config/db');
const { createNotification } = require('../utils/helpers');

// GET /api/approvals/pending
const getPendingApprovals = async (req, res, next) => {
  try {
    const { employee_id, project_id, date_from, date_to } = req.query;

    let query = `
      SELECT wl.*,
             p.project_name,
             u.name AS employee_name,
             u.email AS employee_email,
             u.employee_code,
             u.department
      FROM work_logs wl
      JOIN users u ON wl.employee_id = u.id
      JOIN projects p ON wl.project_id = p.id
      WHERE wl.approval_status = 'Pending'
    `;
    const params = [];

    // Business Rule 4 & 5:
    // Managers can only view logs of employees assigned to them.
    // Managers cannot approve their own work logs.
    if (req.user.role === 'manager') {
      query += ` AND u.manager_id = ? AND wl.employee_id != ?`;
      params.push(req.user.id, req.user.id);
    }

    if (employee_id) {
      query += ` AND wl.employee_id = ?`;
      params.push(employee_id);
    }

    if (project_id) {
      query += ` AND wl.project_id = ?`;
      params.push(project_id);
    }

    if (date_from) {
      query += ` AND wl.work_date >= ?`;
      params.push(date_from);
    }

    if (date_to) {
      query += ` AND wl.work_date <= ?`;
      params.push(date_to);
    }

    query += ` ORDER BY wl.submitted_at ASC, wl.work_date ASC`;

    const [pendingLogs] = await pool.query(query, params);

    res.status(200).json({
      success: true,
      count: pendingLogs.length,
      pending_approvals: pendingLogs
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/approvals/:id/approve
const approveWorkLog = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const { id } = req.params;
    const { comments } = req.body;

    await connection.beginTransaction();

    // Lock work log row for update
    const [rows] = await connection.query(
      `SELECT wl.*, u.manager_id, u.name AS employee_name
       FROM work_logs wl
       JOIN users u ON wl.employee_id = u.id
       WHERE wl.id = ? FOR UPDATE`,
      [id]
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Work log not found.'
      });
    }

    const log = rows[0];

    // Check manager authorization
    if (req.user.role === 'manager') {
      if (log.employee_id === req.user.id) {
        await connection.rollback();
        return res.status(403).json({
          success: false,
          message: 'Managers cannot approve their own work logs.'
        });
      }
      if (log.manager_id !== req.user.id) {
        await connection.rollback();
        return res.status(403).json({
          success: false,
          message: 'You can only approve work logs belonging to employees assigned to you.'
        });
      }
    }

    if (log.approval_status === 'Approved') {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'This work log is already approved.'
      });
    }

    // 1. Update work log status to Approved
    await connection.query(
      `UPDATE work_logs
       SET approval_status = 'Approved', rejection_reason = NULL, updated_at = NOW()
       WHERE id = ?`,
      [id]
    );

    // 2. Create approval history record
    await connection.query(
      `INSERT INTO approvals (work_log_id, manager_id, decision, comments)
       VALUES (?, ?, 'Approved', ?)`,
      [id, req.user.id, comments || 'Approved without additional comments']
    );

    // 3. Notify the employee
    await createNotification(
      log.employee_id,
      `Your work log "${log.task_title}" was approved by ${req.user.name}.`,
      'approval_granted',
      connection
    );

    await connection.commit();

    res.status(200).json({
      success: true,
      message: 'Work log approved successfully.'
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// POST /api/approvals/:id/reject
const rejectWorkLog = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const { id } = req.params;
    const { rejection_reason, comments } = req.body;

    const reason = (rejection_reason || comments || '').trim();

    // Mandatory rejection reason requirement
    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is mandatory when rejecting a work log.'
      });
    }

    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT wl.*, u.manager_id, u.name AS employee_name
       FROM work_logs wl
       JOIN users u ON wl.employee_id = u.id
       WHERE wl.id = ? FOR UPDATE`,
      [id]
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Work log not found.'
      });
    }

    const log = rows[0];

    // Check manager authorization
    if (req.user.role === 'manager') {
      if (log.employee_id === req.user.id) {
        await connection.rollback();
        return res.status(403).json({
          success: false,
          message: 'Managers cannot reject their own work logs.'
        });
      }
      if (log.manager_id !== req.user.id) {
        await connection.rollback();
        return res.status(403).json({
          success: false,
          message: 'You can only reject work logs belonging to employees assigned to you.'
        });
      }
    }

    // 1. Update work log status to Rejected
    await connection.query(
      `UPDATE work_logs
       SET approval_status = 'Rejected', rejection_reason = ?, updated_at = NOW()
       WHERE id = ?`,
      [reason, id]
    );

    // 2. Create approval history record
    await connection.query(
      `INSERT INTO approvals (work_log_id, manager_id, decision, comments)
       VALUES (?, ?, 'Rejected', ?)`,
      [id, req.user.id, reason]
    );

    // 3. Notify the employee
    await createNotification(
      log.employee_id,
      `Your work log "${log.task_title}" was rejected by ${req.user.name}. Reason: ${reason}`,
      'approval_rejected',
      connection
    );

    await connection.commit();

    res.status(200).json({
      success: true,
      message: 'Work log rejected. The employee has been notified with the rejection reason.'
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// GET /api/approvals/history
const getApprovalHistory = async (req, res, next) => {
  try {
    const { employee_id, manager_id, decision, date_from, date_to } = req.query;

    let query = `
      SELECT a.id AS approval_id,
             a.decision,
             a.comments,
             a.created_at AS decision_date,
             wl.id AS work_log_id,
             wl.work_date,
             wl.task_title,
             wl.task_category,
             wl.hours_worked,
             wl.submitted_at,
             wl.rejection_reason,
             p.project_name,
             emp.name AS employee_name,
             emp.employee_code AS employee_code,
             emp.department AS employee_department,
             mgr.name AS manager_name,
             mgr.employee_code AS manager_code
      FROM approvals a
      JOIN work_logs wl ON a.work_log_id = wl.id
      JOIN users emp ON wl.employee_id = emp.id
      JOIN users mgr ON a.manager_id = mgr.id
      JOIN projects p ON wl.project_id = p.id
      WHERE 1=1
    `;
    const params = [];

    // Role-based visibility
    if (req.user.role === 'employee') {
      query += ` AND wl.employee_id = ?`;
      params.push(req.user.id);
    } else if (req.user.role === 'manager') {
      query += ` AND (emp.manager_id = ? OR a.manager_id = ?)`;
      params.push(req.user.id, req.user.id);
    }

    if (employee_id) {
      query += ` AND wl.employee_id = ?`;
      params.push(employee_id);
    }

    if (manager_id) {
      query += ` AND a.manager_id = ?`;
      params.push(manager_id);
    }

    if (decision) {
      query += ` AND a.decision = ?`;
      params.push(decision);
    }

    if (date_from) {
      query += ` AND a.created_at >= ?`;
      params.push(date_from);
    }

    if (date_to) {
      query += ` AND a.created_at <= ?`;
      params.push(date_to + ' 23:59:59');
    }

    query += ` ORDER BY a.created_at DESC`;

    const [history] = await pool.query(query, params);

    res.status(200).json({
      success: true,
      count: history.length,
      history
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPendingApprovals,
  approveWorkLog,
  rejectWorkLog,
  getApprovalHistory
};
