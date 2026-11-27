const pool = require('../config/db');

// GET /api/dashboard/employee
const getEmployeeDashboard = async (req, res, next) => {
  try {
    const employeeId = req.user.id;

    // 1. Summary Counts
    const [counts] = await pool.query(
      `SELECT
        COUNT(*) AS total_logs,
        SUM(CASE WHEN approval_status = 'Pending' THEN 1 ELSE 0 END) AS pending_count,
        SUM(CASE WHEN approval_status = 'Approved' THEN 1 ELSE 0 END) AS approved_count,
        SUM(CASE WHEN approval_status = 'Rejected' THEN 1 ELSE 0 END) AS rejected_count,
        SUM(CASE WHEN approval_status = 'Draft' THEN 1 ELSE 0 END) AS draft_count
       FROM work_logs
       WHERE employee_id = ?`,
      [employeeId]
    );

    // 2. Monthly Working Hours (Current Month)
    const [monthHours] = await pool.query(
      `SELECT COALESCE(SUM(hours_worked), 0) AS monthly_hours
       FROM work_logs
       WHERE employee_id = ?
         AND MONTH(work_date) = MONTH(CURRENT_DATE())
         AND YEAR(work_date) = YEAR(CURRENT_DATE())`,
      [employeeId]
    );

    // 3. Current Week's Working Hours (Last 7 Days / Current Week)
    const [weekData] = await pool.query(
      `SELECT
         DATE_FORMAT(work_date, '%Y-%m-%d') AS date,
         DAYNAME(work_date) AS day_name,
         COALESCE(SUM(hours_worked), 0) AS total_hours
       FROM work_logs
       WHERE employee_id = ?
         AND work_date >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 DAY)
       GROUP BY work_date, DAYNAME(work_date)
       ORDER BY work_date ASC`,
      [employeeId]
    );

    // Fill in last 7 days even if 0 hours
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const found = weekData.find((item) => item.date === dateStr);
      last7Days.push({
        date: dateStr,
        day: dayName,
        hours: found ? parseFloat(found.total_hours) : 0
      });
    }

    const currentWeekTotalHours = last7Days.reduce((acc, curr) => acc + curr.hours, 0);

    // 4. Recent Work Logs (Last 5)
    const [recentLogs] = await pool.query(
      `SELECT wl.*, p.project_name
       FROM work_logs wl
       JOIN projects p ON wl.project_id = p.id
       WHERE wl.employee_id = ?
       ORDER BY wl.work_date DESC, wl.created_at DESC
       LIMIT 5`,
      [employeeId]
    );

    // 5. Recent Activities / Notifications
    const [recentActivities] = await pool.query(
      `SELECT id, message, notification_type, is_read, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 5`,
      [employeeId]
    );

    res.status(200).json({
      success: true,
      data: {
        summary: {
          total_logs: parseInt(counts[0].total_logs || 0, 10),
          pending: parseInt(counts[0].pending_count || 0, 10),
          approved: parseInt(counts[0].approved_count || 0, 10),
          rejected: parseInt(counts[0].rejected_count || 0, 10),
          draft: parseInt(counts[0].draft_count || 0, 10),
          monthly_hours: parseFloat(monthHours[0].monthly_hours || 0).toFixed(1),
          weekly_hours: currentWeekTotalHours.toFixed(1)
        },
        weekly_chart: last7Days,
        recent_logs: recentLogs,
        recent_activities: recentActivities
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/dashboard/manager
const getManagerDashboard = async (req, res, next) => {
  try {
    const managerId = req.user.id;

    // 1. Total Team Members
    const [teamCount] = await pool.query(
      `SELECT COUNT(*) AS total_members
       FROM users
       WHERE manager_id = ? AND account_status = 'active'`,
      [managerId]
    );

    // 2. Pending Approvals
    const [pendingCount] = await pool.query(
      `SELECT COUNT(*) AS pending_approvals
       FROM work_logs wl
       JOIN users u ON wl.employee_id = u.id
       WHERE u.manager_id = ? AND wl.approval_status = 'Pending' AND wl.employee_id != ?`,
      [managerId, managerId]
    );

    // 3. Approved This Month & Rejected This Month (by this manager)
    const [monthlyApprovals] = await pool.query(
      `SELECT
        SUM(CASE WHEN a.decision = 'Approved' THEN 1 ELSE 0 END) AS approved_month,
        SUM(CASE WHEN a.decision = 'Rejected' THEN 1 ELSE 0 END) AS rejected_month
       FROM approvals a
       WHERE a.manager_id = ?
         AND MONTH(a.created_at) = MONTH(CURRENT_DATE())
         AND YEAR(a.created_at) = YEAR(CURRENT_DATE())`,
      [managerId]
    );

    // 4. Pending Submissions List
    const [pendingSubmissions] = await pool.query(
      `SELECT wl.*,
              p.project_name,
              u.name AS employee_name,
              u.employee_code,
              u.department
       FROM work_logs wl
       JOIN users u ON wl.employee_id = u.id
       JOIN projects p ON wl.project_id = p.id
       WHERE u.manager_id = ? AND wl.approval_status = 'Pending' AND wl.employee_id != ?
       ORDER BY wl.submitted_at ASC, wl.work_date ASC
       LIMIT 10`,
      [managerId, managerId]
    );

    // 5. Team Working Summary (by team members this month)
    const [teamSummary] = await pool.query(
      `SELECT u.id, u.name, u.employee_code, u.department,
              COUNT(wl.id) AS total_entries,
              COALESCE(SUM(wl.hours_worked), 0) AS total_hours,
              SUM(CASE WHEN wl.approval_status = 'Pending' THEN 1 ELSE 0 END) AS pending_entries,
              SUM(CASE WHEN wl.approval_status = 'Approved' THEN 1 ELSE 0 END) AS approved_entries
       FROM users u
       LEFT JOIN work_logs wl ON u.id = wl.employee_id
            AND MONTH(wl.work_date) = MONTH(CURRENT_DATE())
            AND YEAR(wl.work_date) = YEAR(CURRENT_DATE())
       WHERE u.manager_id = ? AND u.account_status = 'active'
       GROUP BY u.id, u.name, u.employee_code, u.department
       ORDER BY total_hours DESC`,
      [managerId]
    );

    res.status(200).json({
      success: true,
      data: {
        summary: {
          total_team_members: parseInt(teamCount[0].total_members || 0, 10),
          pending_approvals: parseInt(pendingCount[0].pending_approvals || 0, 10),
          approved_this_month: parseInt(monthlyApprovals[0]?.approved_month || 0, 10),
          rejected_this_month: parseInt(monthlyApprovals[0]?.rejected_month || 0, 10)
        },
        pending_submissions: pendingSubmissions,
        team_summary: teamSummary
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/dashboard/hr
const getHRDashboard = async (req, res, next) => {
  try {
    // 1. Employee stats
    const [userStats] = await pool.query(
      `SELECT
        COUNT(*) AS total_employees,
        SUM(CASE WHEN account_status = 'active' THEN 1 ELSE 0 END) AS active_employees,
        SUM(CASE WHEN role = 'manager' AND account_status = 'active' THEN 1 ELSE 0 END) AS total_managers,
        SUM(CASE WHEN role = 'employee' AND account_status = 'active' THEN 1 ELSE 0 END) AS active_staff
       FROM users`
    );

    // 2. Pending Work Log Approvals across system
    const [pendingStats] = await pool.query(
      `SELECT COUNT(*) AS total_pending FROM work_logs WHERE approval_status = 'Pending'`
    );

    // 3. Work Logs This Month & Status breakdown
    const [logStats] = await pool.query(
      `SELECT
        COUNT(*) AS total_this_month,
        SUM(CASE WHEN approval_status = 'Approved' THEN 1 ELSE 0 END) AS approved_month,
        SUM(CASE WHEN approval_status = 'Rejected' THEN 1 ELSE 0 END) AS rejected_month,
        SUM(CASE WHEN approval_status = 'Pending' THEN 1 ELSE 0 END) AS pending_month,
        COALESCE(SUM(hours_worked), 0) AS total_hours_this_month
       FROM work_logs
       WHERE MONTH(work_date) = MONTH(CURRENT_DATE())
         AND YEAR(work_date) = YEAR(CURRENT_DATE())`
    );

    // 4. Department distribution
    const [deptStats] = await pool.query(
      `SELECT department,
              COUNT(id) AS employee_count
       FROM users
       WHERE account_status = 'active'
       GROUP BY department
       ORDER BY employee_count DESC`
    );

    // 5. Recent System Work Logs
    const [recentSystemLogs] = await pool.query(
      `SELECT wl.*, p.project_name, u.name AS employee_name, u.employee_code, u.department
       FROM work_logs wl
       JOIN projects p ON wl.project_id = p.id
       JOIN users u ON wl.employee_id = u.id
       ORDER BY wl.created_at DESC
       LIMIT 6`
    );

    res.status(200).json({
      success: true,
      data: {
        summary: {
          total_employees: parseInt(userStats[0].total_employees || 0, 10),
          active_employees: parseInt(userStats[0].active_employees || 0, 10),
          managers: parseInt(userStats[0].total_managers || 0, 10),
          pending_approvals: parseInt(pendingStats[0].total_pending || 0, 10),
          total_logs_this_month: parseInt(logStats[0].total_this_month || 0, 10),
          approved_logs: parseInt(logStats[0].approved_month || 0, 10),
          rejected_logs: parseInt(logStats[0].rejected_month || 0, 10),
          total_hours_this_month: parseFloat(logStats[0].total_hours_this_month || 0).toFixed(1)
        },
        department_distribution: deptStats,
        recent_logs: recentSystemLogs
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEmployeeDashboard,
  getManagerDashboard,
  getHRDashboard
};
