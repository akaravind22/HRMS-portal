const bcrypt = require('bcryptjs');
const pool = require('../config/db');

// GET /api/employees
const getEmployees = async (req, res, next) => {
  try {
    const { role, department, status, search } = req.query;
    let query = `
      SELECT u.id, u.employee_code, u.name, u.email, u.role, u.department,
             u.manager_id, u.account_status, u.created_at, m.name AS manager_name
      FROM users u
      LEFT JOIN users m ON u.manager_id = m.id
      WHERE 1=1
    `;
    const params = [];

    // If manager, only view assigned employees (or all if specified for assign purposes by HR)
    if (req.user.role === 'manager') {
      query += ` AND (u.manager_id = ? OR u.id = ?)`;
      params.push(req.user.id, req.user.id);
    }

    if (role) {
      query += ` AND u.role = ?`;
      params.push(role);
    }

    if (department) {
      query += ` AND u.department = ?`;
      params.push(department);
    }

    if (status) {
      query += ` AND u.account_status = ?`;
      params.push(status);
    }

    if (search) {
      query += ` AND (u.name LIKE ? OR u.email LIKE ? OR u.employee_code LIKE ?)`;
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    query += ` ORDER BY u.name ASC`;

    const [employees] = await pool.query(query, params);

    res.status(200).json({
      success: true,
      count: employees.length,
      employees
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/employees/:id
const getEmployeeById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check permissions
    if (req.user.role === 'employee' && parseInt(id, 10) !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Permission denied to view other employee details.'
      });
    }

    const [rows] = await pool.query(
      `SELECT u.id, u.employee_code, u.name, u.email, u.role, u.department,
              u.manager_id, u.account_status, u.created_at, m.name AS manager_name
       FROM users u
       LEFT JOIN users m ON u.manager_id = m.id
       WHERE u.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.'
      });
    }

    // Manager can only view assigned employee
    if (req.user.role === 'manager' && rows[0].manager_id !== req.user.id && rows[0].id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only view details of employees assigned to you.'
      });
    }

    res.status(200).json({
      success: true,
      employee: rows[0]
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/employees (HR Admin only)
const createEmployee = async (req, res, next) => {
  try {
    const { employee_code, name, email, password, role, department, manager_id } = req.body;

    if (!employee_code || !name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Employee code, name, email, password, and role are required.'
      });
    }

    // Check duplicate code or email
    const [existing] = await pool.query(
      `SELECT id FROM users WHERE email = ? OR employee_code = ?`,
      [email.toLowerCase().trim(), employee_code.trim()]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'An employee with this email or employee code already exists.'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const assignedManager = manager_id ? parseInt(manager_id, 10) : null;

    const [result] = await pool.query(
      `INSERT INTO users (employee_code, name, email, password, role, department, manager_id, account_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`,
      [
        employee_code.trim(),
        name.trim(),
        email.toLowerCase().trim(),
        hashedPassword,
        role,
        department || 'Engineering',
        assignedManager
      ]
    );

    const [newEmp] = await pool.query(
      `SELECT u.id, u.employee_code, u.name, u.email, u.role, u.department,
              u.manager_id, u.account_status, u.created_at, m.name AS manager_name
       FROM users u
       LEFT JOIN users m ON u.manager_id = m.id
       WHERE u.id = ?`,
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Employee account created successfully.',
      employee: newEmp[0]
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/employees/:id (HR Admin only)
const updateEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { employee_code, name, email, role, department, manager_id, password } = req.body;

    const [existing] = await pool.query(`SELECT id FROM users WHERE id = ?`, [id]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.'
      });
    }

    // Check email uniqueness if modified
    if (email) {
      const [emailCheck] = await pool.query(
        `SELECT id FROM users WHERE email = ? AND id != ?`,
        [email.toLowerCase().trim(), id]
      );
      if (emailCheck.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'This email is already in use by another account.'
        });
      }
    }

    // Check employee_code uniqueness if modified
    if (employee_code) {
      const [codeCheck] = await pool.query(
        `SELECT id FROM users WHERE employee_code = ? AND id != ?`,
        [employee_code.trim(), id]
      );
      if (codeCheck.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'This employee code is already assigned to another account.'
        });
      }
    }

    const assignedManager = manager_id ? parseInt(manager_id, 10) : null;

    if (password && password.trim().length >= 6) {
      const hashedPassword = await bcrypt.hash(password, 10);
      await pool.query(
        `UPDATE users
         SET employee_code = COALESCE(?, employee_code),
             name = COALESCE(?, name),
             email = COALESCE(?, email),
             role = COALESCE(?, role),
             department = COALESCE(?, department),
             manager_id = ?,
             password = ?
         WHERE id = ?`,
        [
          employee_code ? employee_code.trim() : null,
          name ? name.trim() : null,
          email ? email.toLowerCase().trim() : null,
          role || null,
          department || null,
          assignedManager,
          hashedPassword,
          id
        ]
      );
    } else {
      await pool.query(
        `UPDATE users
         SET employee_code = COALESCE(?, employee_code),
             name = COALESCE(?, name),
             email = COALESCE(?, email),
             role = COALESCE(?, role),
             department = COALESCE(?, department),
             manager_id = ?
         WHERE id = ?`,
        [
          employee_code ? employee_code.trim() : null,
          name ? name.trim() : null,
          email ? email.toLowerCase().trim() : null,
          role || null,
          department || null,
          assignedManager,
          id
        ]
      );
    }

    const [updated] = await pool.query(
      `SELECT u.id, u.employee_code, u.name, u.email, u.role, u.department,
              u.manager_id, u.account_status, u.created_at, m.name AS manager_name
       FROM users u
       LEFT JOIN users m ON u.manager_id = m.id
       WHERE u.id = ?`,
      [id]
    );

    res.status(200).json({
      success: true,
      message: 'Employee updated successfully.',
      employee: updated[0]
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/employees/:id/status (HR Admin only)
const updateStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { account_status } = req.body;

    if (!account_status || !['active', 'inactive'].includes(account_status)) {
      return res.status(400).json({
        success: false,
        message: 'Valid account_status ("active" or "inactive") is required.'
      });
    }

    const [result] = await pool.query(
      `UPDATE users SET account_status = ? WHERE id = ?`,
      [account_status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.'
      });
    }

    res.status(200).json({
      success: true,
      message: `Employee account status updated to ${account_status}.`
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  updateStatus
};
