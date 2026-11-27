const pool = require('../config/db');

// GET /api/reports/worklogs
const getWorkLogReports = async (req, res, next) => {
  try {
    const {
      date_from,
      date_to,
      department,
      project_id,
      employee_id,
      manager_id,
      approval_status
    } = req.query;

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
    const params = [];

    // Role-based scoping
    if (req.user.role === 'employee') {
      query += ` AND wl.employee_id = ?`;
      params.push(req.user.id);
    } else if (req.user.role === 'manager') {
      query += ` AND (u.manager_id = ? OR wl.employee_id = ?)`;
      params.push(req.user.id, req.user.id);
    }

    if (date_from) {
      query += ` AND wl.work_date >= ?`;
      params.push(date_from);
    }
    if (date_to) {
      query += ` AND wl.work_date <= ?`;
      params.push(date_to);
    }
    if (department) {
      query += ` AND u.department = ?`;
      params.push(department);
    }
    if (project_id) {
      query += ` AND wl.project_id = ?`;
      params.push(project_id);
    }
    if (employee_id) {
      query += ` AND wl.employee_id = ?`;
      params.push(employee_id);
    }
    if (manager_id) {
      query += ` AND u.manager_id = ?`;
      params.push(manager_id);
    }
    if (approval_status) {
      query += ` AND wl.approval_status = ?`;
      params.push(approval_status);
    }

    query += ` ORDER BY wl.work_date DESC, wl.id DESC`;

    const [logs] = await pool.query(query, params);

    // Calculate aggregated stats
    const totalHours = logs.reduce((sum, item) => sum + parseFloat(item.hours_worked || 0), 0);
    const approvedHours = logs
      .filter((i) => i.approval_status === 'Approved')
      .reduce((sum, item) => sum + parseFloat(item.hours_worked || 0), 0);

    res.status(200).json({
      success: true,
      count: logs.length,
      total_hours: totalHours.toFixed(1),
      approved_hours: approvedHours.toFixed(1),
      reports: logs
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/reports/employee
const getEmployeeReport = async (req, res, next) => {
  try {
    const { date_from, date_to, department } = req.query;

    let query = `
      SELECT u.id,
             u.employee_code,
             u.name,
             u.department,
             m.name AS manager_name,
             COUNT(wl.id) AS total_logs,
             COALESCE(SUM(wl.hours_worked), 0) AS total_hours,
             COALESCE(SUM(CASE WHEN wl.approval_status = 'Approved' THEN wl.hours_worked ELSE 0 END), 0) AS approved_hours,
             COALESCE(SUM(CASE WHEN wl.approval_status = 'Pending' THEN wl.hours_worked ELSE 0 END), 0) AS pending_hours,
             COALESCE(SUM(CASE WHEN wl.approval_status = 'Rejected' THEN wl.hours_worked ELSE 0 END), 0) AS rejected_hours,
             COUNT(DISTINCT wl.project_id) AS projects_count
      FROM users u
      LEFT JOIN users m ON u.manager_id = m.id
      LEFT JOIN work_logs wl ON u.id = wl.employee_id
    `;
    const params = [];
    const dateFilters = [];

    if (date_from) {
      dateFilters.push(`wl.work_date >= ?`);
      params.push(date_from);
    }
    if (date_to) {
      dateFilters.push(`wl.work_date <= ?`);
      params.push(date_to);
    }

    if (dateFilters.length > 0) {
      query += ` AND (${dateFilters.join(' AND ')})`;
    }

    query += ` WHERE u.account_status = 'active'`;

    // Role-based scoping
    if (req.user.role === 'manager') {
      query += ` AND (u.manager_id = ? OR u.id = ?)`;
      params.push(req.user.id, req.user.id);
    }

    if (department) {
      query += ` AND u.department = ?`;
      params.push(department);
    }

    query += ` GROUP BY u.id, u.employee_code, u.name, u.department, m.name ORDER BY total_hours DESC`;

    const [rows] = await pool.query(query, params);

    res.status(200).json({
      success: true,
      employees: rows
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/reports/summary
const getSummaryReport = async (req, res, next) => {
  try {
    // 1. Approval status breakdown
    const [statusBreakdown] = await pool.query(
      `SELECT approval_status,
              COUNT(*) AS count,
              COALESCE(SUM(hours_worked), 0) AS total_hours
       FROM work_logs
       GROUP BY approval_status`
    );

    // 2. Project-wise working hours
    const [projectHours] = await pool.query(
      `SELECT p.id,
              p.project_name,
              COUNT(wl.id) AS log_count,
              COALESCE(SUM(wl.hours_worked), 0) AS total_hours
       FROM projects p
       LEFT JOIN work_logs wl ON p.id = wl.project_id
       GROUP BY p.id, p.project_name
       ORDER BY total_hours DESC`
    );

    // 3. Task Category distribution
    const [categoryHours] = await pool.query(
      `SELECT task_category,
              COUNT(id) AS log_count,
              COALESCE(SUM(hours_worked), 0) AS total_hours
       FROM work_logs
       GROUP BY task_category
       ORDER BY total_hours DESC`
    );

    // 4. Weekly Working Hours (Last 8 Weeks)
    const [weeklyTrend] = await pool.query(
      `SELECT
         YEARWEEK(work_date, 1) AS year_week,
         DATE_FORMAT(MIN(work_date), '%b %d') AS week_start,
         COALESCE(SUM(hours_worked), 0) AS hours
       FROM work_logs
       WHERE work_date >= DATE_SUB(CURRENT_DATE(), INTERVAL 8 WEEK)
       GROUP BY YEARWEEK(work_date, 1)
       ORDER BY year_week ASC`
    );

    // 5. Monthly Working Hours (Last 6 Months)
    const [monthlyTrend] = await pool.query(
      `SELECT
         DATE_FORMAT(work_date, '%Y-%m') AS month_key,
         DATE_FORMAT(work_date, '%b %Y') AS month_label,
         COALESCE(SUM(hours_worked), 0) AS hours
       FROM work_logs
       WHERE work_date >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH)
       GROUP BY month_key, month_label
       ORDER BY month_key ASC`
    );

    res.status(200).json({
      success: true,
      summary: {
        approval_status: statusBreakdown,
        project_hours: projectHours,
        category_distribution: categoryHours,
        weekly_trend: weeklyTrend,
        monthly_trend: monthlyTrend
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/reports/export (CSV export)
const exportWorkLogsCSV = async (req, res, next) => {
  try {
    const { date_from, date_to, department, project_id, approval_status } = req.query;

    let query = `
      SELECT wl.id,
             DATE_FORMAT(wl.work_date, '%Y-%m-%d') AS work_date,
             u.employee_code,
             u.name AS employee_name,
             u.department,
             COALESCE(m.name, 'N/A') AS manager_name,
             p.project_name,
             wl.task_category,
             wl.task_title,
             wl.description,
             wl.hours_worked,
             wl.work_status,
             wl.approval_status,
             COALESCE(wl.rejection_reason, '') AS rejection_reason,
             DATE_FORMAT(wl.submitted_at, '%Y-%m-%d %H:%i') AS submitted_at
      FROM work_logs wl
      JOIN users u ON wl.employee_id = u.id
      JOIN projects p ON wl.project_id = p.id
      LEFT JOIN users m ON u.manager_id = m.id
      WHERE 1=1
    `;
    const params = [];

    // Role-based visibility
    if (req.user.role === 'employee') {
      query += ` AND wl.employee_id = ?`;
      params.push(req.user.id);
    } else if (req.user.role === 'manager') {
      query += ` AND (u.manager_id = ? OR wl.employee_id = ?)`;
      params.push(req.user.id, req.user.id);
    }

    if (date_from) {
      query += ` AND wl.work_date >= ?`;
      params.push(date_from);
    }
    if (date_to) {
      query += ` AND wl.work_date <= ?`;
      params.push(date_to);
    }
    if (department) {
      query += ` AND u.department = ?`;
      params.push(department);
    }
    if (project_id) {
      query += ` AND wl.project_id = ?`;
      params.push(project_id);
    }
    if (approval_status) {
      query += ` AND wl.approval_status = ?`;
      params.push(approval_status);
    }

    query += ` ORDER BY wl.work_date DESC`;

    const [rows] = await pool.query(query, params);

    // Escape CSV values helper
    const escapeCsv = (str) => {
      if (str === null || str === undefined) return '""';
      const clean = String(str).replace(/"/g, '""').replace(/\r?\n/g, ' ');
      return `"${clean}"`;
    };

    const headers = [
      'Log ID',
      'Work Date',
      'Employee Code',
      'Employee Name',
      'Department',
      'Manager',
      'Project',
      'Category',
      'Task Title',
      'Description',
      'Hours',
      'Work Status',
      'Approval Status',
      'Rejection Reason',
      'Submitted At'
    ];

    const csvLines = [headers.join(',')];

    for (const r of rows) {
      csvLines.push([
        r.id,
        escapeCsv(r.work_date),
        escapeCsv(r.employee_code),
        escapeCsv(r.employee_name),
        escapeCsv(r.department),
        escapeCsv(r.manager_name),
        escapeCsv(r.project_name),
        escapeCsv(r.task_category),
        escapeCsv(r.task_title),
        escapeCsv(r.description),
        r.hours_worked,
        escapeCsv(r.work_status),
        escapeCsv(r.approval_status),
        escapeCsv(r.rejection_reason),
        escapeCsv(r.submitted_at)
      ].join(','));
    }

    const csvContent = csvLines.join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="work_logs_${new Date().toISOString().split('T')[0]}.csv"`);
    res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWorkLogReports,
  getEmployeeReport,
  getSummaryReport,
  exportWorkLogsCSV
};
