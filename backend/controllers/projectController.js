const pool = require('../config/db');

// GET /api/projects
const getProjects = async (req, res, next) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT p.*,
             COUNT(wl.id) AS total_work_logs,
             COALESCE(SUM(wl.hours_worked), 0) AS total_hours_logged
      FROM projects p
      LEFT JOIN work_logs wl ON p.id = wl.project_id
    `;
    const params = [];

    if (status) {
      query += ` WHERE p.status = ?`;
      params.push(status);
    }

    query += ` GROUP BY p.id ORDER BY p.project_name ASC`;

    const [projects] = await pool.query(query, params);

    res.status(200).json({
      success: true,
      projects
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/projects (HR Admin only)
const createProject = async (req, res, next) => {
  try {
    const { project_name, project_description, status } = req.body;

    if (!project_name || project_name.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Project name is required.'
      });
    }

    const [existing] = await pool.query(
      `SELECT id FROM projects WHERE project_name = ?`,
      [project_name.trim()]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'A project with this name already exists.'
      });
    }

    const [result] = await pool.query(
      `INSERT INTO projects (project_name, project_description, status) VALUES (?, ?, ?)`,
      [project_name.trim(), project_description || null, status || 'active']
    );

    const [newProj] = await pool.query(`SELECT * FROM projects WHERE id = ?`, [result.insertId]);

    res.status(201).json({
      success: true,
      message: 'Project created successfully.',
      project: newProj[0]
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/projects/:id (HR Admin only)
const updateProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { project_name, project_description, status } = req.body;

    if (project_name) {
      const [existing] = await pool.query(
        `SELECT id FROM projects WHERE project_name = ? AND id != ?`,
        [project_name.trim(), id]
      );
      if (existing.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Another project with this name already exists.'
        });
      }
    }

    await pool.query(
      `UPDATE projects
       SET project_name = COALESCE(?, project_name),
           project_description = COALESCE(?, project_description),
           status = COALESCE(?, status)
       WHERE id = ?`,
      [project_name ? project_name.trim() : null, project_description !== undefined ? project_description : null, status || null, id]
    );

    const [updated] = await pool.query(`SELECT * FROM projects WHERE id = ?`, [id]);

    res.status(200).json({
      success: true,
      message: 'Project updated successfully.',
      project: updated[0]
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProjects,
  createProject,
  updateProject
};
