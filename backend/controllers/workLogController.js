const pool = require('../config/db');
const { createNotification } = require('../utils/helpers');

// POST /api/worklogs
const createWorkLog = async (req, res, next) => {
  try {
    const {
      project_id,
      work_date,
      task_title,
      task_category,
      description,
      hours_worked,
      work_status,
      remarks,
      submit_now // boolean: if true, immediately submit as Pending
    } = req.body;

    // Validation
    if (!project_id || !work_date || !task_title || !task_category || !description || hours_worked === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in all required fields (Project, Work Date, Title, Category, Description, and Hours).'
      });
    }

    const hours = parseFloat(hours_worked);
    if (isNaN(hours) || hours <= 0 || hours > 24) {
      return res.status(400).json({
        success: false,
        message: 'Working hours must be a positive number up to 24 hours.'
      });
    }

    const initialApprovalStatus = submit_now ? 'Pending' : 'Draft';
    const submittedAt = submit_now ? new Date() : null;

    const [result] = await pool.query(
      `INSERT INTO work_logs (
        employee_id, project_id, work_date, task_title, task_category,
        description, hours_worked, work_status, approval_status, remarks, submitted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        project_id,
        work_date,
        task_title.trim(),
        task_category,
        description.trim(),
        hours,
        work_status || 'Completed',
        initialApprovalStatus,
        remarks || null,
        submittedAt
      ]
    );

    // If submitted immediately, notify manager if assigned
    if (submit_now && req.user.manager_id) {
      await createNotification(
        req.user.manager_id,
        `New work log "${task_title.trim()}" submitted by ${req.user.name} awaiting approval.`,
        'approval_request'
      );
    }

    const [newLog] = await pool.query(
      `SELECT wl.*, p.project_name, u.name AS employee_name, u.employee_code
       FROM work_logs wl
       JOIN projects p ON wl.project_id = p.id
       JOIN users u ON wl.employee_id = u.id
       WHERE wl.id = ?`,
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: submit_now ? 'Work log submitted for approval successfully.' : 'Work log saved as draft.',
      work_log: newLog[0]
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/worklogs
const getWorkLogs = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      approval_status,
      work_status,
      task_category,
      project_id,
      employee_id,
      date_from,
      date_to,
      search,
      view // 'my' or 'team' or 'all'
    } = req.query;

    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const params = [];
    let countQuery = `
      SELECT COUNT(*) AS total
      FROM work_logs wl
      JOIN users u ON wl.employee_id = u.id
      JOIN projects p ON wl.project_id = p.id
      WHERE 1=1
    `;
    let query = `
      SELECT wl.*,
             p.project_name,
             u.name AS employee_name,
             u.employee_code,
             u.department,
             m.name AS manager_name
      FROM work_logs wl
      JOIN users u ON wl.employee_id = u.id
      JOIN projects p ON wl.project_id = p.id
      LEFT JOIN users m ON u.manager_id = m.id
      WHERE 1=1
    `;

    // Role-based visibility enforcement
    if (req.user.role === 'employee') {
      // Employees can only ever view their own work logs
      query += ` AND wl.employee_id = ?`;
      countQuery += ` AND wl.employee_id = ?`;
      params.push(req.user.id);
    } else if (req.user.role === 'manager') {
      if (view === 'my') {
        query += ` AND wl.employee_id = ?`;
        countQuery += ` AND wl.employee_id = ?`;
        params.push(req.user.id);
      } else {
        // By default or view=team: assigned team members or own
        query += ` AND (u.manager_id = ? OR wl.employee_id = ?)`;
        countQuery += ` AND (u.manager_id = ? OR wl.employee_id = ?)`;
        params.push(req.user.id, req.user.id);
      }
    } else if (req.user.role === 'hr_admin') {
      // HR admin can view all or filter by specific employee
      if (employee_id) {
        query += ` AND wl.employee_id = ?`;
        countQuery += ` AND wl.employee_id = ?`;
        params.push(employee_id);
      }
    }

    // Additional Filters
    if (approval_status) {
      query += ` AND wl.approval_status = ?`;
      countQuery += ` AND wl.approval_status = ?`;
      params.push(approval_status);
    }

    if (work_status) {
      query += ` AND wl.work_status = ?`;
      countQuery += ` AND wl.work_status = ?`;
      params.push(work_status);
    }

    if (task_category) {
      query += ` AND wl.task_category = ?`;
      countQuery += ` AND wl.task_category = ?`;
      params.push(task_category);
    }

    if (project_id) {
      query += ` AND wl.project_id = ?`;
      countQuery += ` AND wl.project_id = ?`;
      params.push(project_id);
    }

    if (date_from) {
      query += ` AND wl.work_date >= ?`;
      countQuery += ` AND wl.work_date >= ?`;
      params.push(date_from);
    }

    if (date_to) {
      query += ` AND wl.work_date <= ?`;
      countQuery += ` AND wl.work_date <= ?`;
      params.push(date_to);
    }

    if (search) {
      const searchTerm = `%${search}%`;
      query += ` AND (wl.task_title LIKE ? OR wl.description LIKE ? OR u.name LIKE ?)`;
      countQuery += ` AND (wl.task_title LIKE ? OR wl.description LIKE ? OR u.name LIKE ?)`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    // Execute count
    const [countResult] = await pool.query(countQuery, params);
    const total = countResult[0].total;

    // Execute paginated select
    query += ` ORDER BY wl.work_date DESC, wl.created_at DESC LIMIT ? OFFSET ?`;
    const paginatedParams = [...params, parseInt(limit, 10), offset];
    const [logs] = await pool.query(query, paginatedParams);

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page, 10),
      totalPages: Math.ceil(total / parseInt(limit, 10)) || 1,
      work_logs: logs
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/worklogs/:id
const getWorkLogById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(
      `SELECT wl.*,
              p.project_name,
              u.name AS employee_name,
              u.email AS employee_email,
              u.employee_code,
              u.department,
              u.manager_id,
              m.name AS manager_name
       FROM work_logs wl
       JOIN projects p ON wl.project_id = p.id
       JOIN users u ON wl.employee_id = u.id
       LEFT JOIN users m ON u.manager_id = m.id
       WHERE wl.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Work log not found.'
      });
    }

    const log = rows[0];

    // Authorization checks
    if (req.user.role === 'employee' && log.employee_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are only allowed to view your own work logs.'
      });
    }

    if (req.user.role === 'manager' && log.manager_id !== req.user.id && log.employee_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are only allowed to view work logs of your assigned team members.'
      });
    }

    // Fetch approval history for this work log
    const [approvals] = await pool.query(
      `SELECT a.*, u.name AS manager_name, u.employee_code AS manager_code
       FROM approvals a
       JOIN users u ON a.manager_id = u.id
       WHERE a.work_log_id = ?
       ORDER BY a.created_at DESC`,
      [id]
    );

    res.status(200).json({
      success: true,
      work_log: {
        ...log,
        approval_history: approvals
      }
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/worklogs/:id
const updateWorkLog = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      project_id,
      work_date,
      task_title,
      task_category,
      description,
      hours_worked,
      work_status,
      remarks,
      submit_now
    } = req.body;

    const [existing] = await pool.query(`SELECT * FROM work_logs WHERE id = ?`, [id]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Work log not found.'
      });
    }

    const log = existing[0];

    // Ownership check: only owner can edit their work log
    if (log.employee_id !== req.user.id && req.user.role !== 'hr_admin') {
      return res.status(403).json({
        success: false,
        message: 'You can only edit your own work logs.'
      });
    }

    // Business Rules:
    // Employees can edit Draft work logs.
    // Employees cannot edit Pending or Approved logs.
    // Rejected logs can be edited and resubmitted.
    if (req.user.role !== 'hr_admin') {
      if (log.approval_status === 'Approved') {
        return res.status(400).json({
          success: false,
          message: 'Approved work logs cannot be edited.'
        });
      }
      if (log.approval_status === 'Pending') {
        return res.status(400).json({
          success: false,
          message: 'Work logs currently pending approval cannot be modified.'
        });
      }
    }

    // Validate hours if supplied
    let hours = log.hours_worked;
    if (hours_worked !== undefined) {
      hours = parseFloat(hours_worked);
      if (isNaN(hours) || hours <= 0 || hours > 24) {
        return res.status(400).json({
          success: false,
          message: 'Working hours must be a positive number up to 24.'
        });
      }
    }

    // If submit_now is true, status becomes 'Pending', clear rejection_reason
    let nextStatus = log.approval_status;
    let submittedAt = log.submitted_at;
    let rejectionReason = log.rejection_reason;

    if (submit_now) {
      nextStatus = 'Pending';
      submittedAt = new Date();
      rejectionReason = null;
    }

    await pool.query(
      `UPDATE work_logs
       SET project_id = COALESCE(?, project_id),
           work_date = COALESCE(?, work_date),
           task_title = COALESCE(?, task_title),
           task_category = COALESCE(?, task_category),
           description = COALESCE(?, description),
           hours_worked = COALESCE(?, hours_worked),
           work_status = COALESCE(?, work_status),
           remarks = COALESCE(?, remarks),
           approval_status = ?,
           submitted_at = ?,
           rejection_reason = ?
       WHERE id = ?`,
      [
        project_id || null,
        work_date || null,
        task_title ? task_title.trim() : null,
        task_category || null,
        description ? description.trim() : null,
        hours,
        work_status || null,
        remarks !== undefined ? remarks : null,
        nextStatus,
        submittedAt,
        rejectionReason,
        id
      ]
    );

    // If submitted, notify manager
    if (submit_now && req.user.manager_id) {
      await createNotification(
        req.user.manager_id,
        `Work log "${task_title || log.task_title}" was updated and submitted by ${req.user.name}.`,
        'approval_request'
      );
    }

    const [updated] = await pool.query(
      `SELECT wl.*, p.project_name, u.name AS employee_name
       FROM work_logs wl
       JOIN projects p ON wl.project_id = p.id
       JOIN users u ON wl.employee_id = u.id
       WHERE wl.id = ?`,
      [id]
    );

    res.status(200).json({
      success: true,
      message: submit_now ? 'Work log updated and submitted for approval.' : 'Work log draft updated.',
      work_log: updated[0]
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/worklogs/:id (Drafts only)
const deleteWorkLog = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.query(`SELECT * FROM work_logs WHERE id = ?`, [id]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Work log not found.'
      });
    }

    const log = existing[0];

    // Ownership check
    if (log.employee_id !== req.user.id && req.user.role !== 'hr_admin') {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own work logs.'
      });
    }

    // Rule: Only Draft work logs can be deleted
    if (log.approval_status !== 'Draft' && req.user.role !== 'hr_admin') {
      return res.status(400).json({
        success: false,
        message: `Only draft work logs can be deleted. This work log has status: ${log.approval_status}.`
      });
    }

    await pool.query(`DELETE FROM work_logs WHERE id = ?`, [id]);

    res.status(200).json({
      success: true,
      message: 'Work log deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/worklogs/:id/submit
const submitWorkLog = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.query(`SELECT * FROM work_logs WHERE id = ?`, [id]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Work log not found.'
      });
    }

    const log = existing[0];

    if (log.employee_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only submit your own work logs.'
      });
    }

    if (log.approval_status === 'Approved') {
      return res.status(400).json({
        success: false,
        message: 'This work log has already been approved.'
      });
    }

    if (log.approval_status === 'Pending') {
      return res.status(400).json({
        success: false,
        message: 'This work log is already pending approval.'
      });
    }

    await pool.query(
      `UPDATE work_logs
       SET approval_status = 'Pending', submitted_at = NOW(), rejection_reason = NULL
       WHERE id = ?`,
      [id]
    );

    // Notify manager
    if (req.user.manager_id) {
      await createNotification(
        req.user.manager_id,
        `Work log "${log.task_title}" was submitted by ${req.user.name} for approval.`,
        'approval_request'
      );
    }

    res.status(200).json({
      success: true,
      message: 'Work log submitted for approval successfully.'
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/worklogs/:id/resubmit
const resubmitWorkLog = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { description, task_title, hours_worked } = req.body;

    const [existing] = await pool.query(`SELECT * FROM work_logs WHERE id = ?`, [id]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Work log not found.'
      });
    }

    const log = existing[0];

    if (log.employee_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only resubmit your own work logs.'
      });
    }

    if (log.approval_status !== 'Rejected') {
      return res.status(400).json({
        success: false,
        message: 'Only rejected work logs can be resubmitted.'
      });
    }

    await pool.query(
      `UPDATE work_logs
       SET approval_status = 'Pending',
           submitted_at = NOW(),
           rejection_reason = NULL,
           task_title = COALESCE(?, task_title),
           description = COALESCE(?, description),
           hours_worked = COALESCE(?, hours_worked)
       WHERE id = ?`,
      [
        task_title ? task_title.trim() : null,
        description ? description.trim() : null,
        hours_worked ? parseFloat(hours_worked) : null,
        id
      ]
    );

    // Notify manager
    if (req.user.manager_id) {
      await createNotification(
        req.user.manager_id,
        `Rejected work log "${log.task_title}" was revised and resubmitted by ${req.user.name}.`,
        'approval_request'
      );
    }

    res.status(200).json({
      success: true,
      message: 'Work log resubmitted for approval successfully.'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createWorkLog,
  getWorkLogs,
  getWorkLogById,
  updateWorkLog,
  deleteWorkLog,
  submitWorkLog,
  resubmitWorkLog
};
