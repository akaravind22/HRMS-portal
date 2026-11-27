const pool = require('../config/db');

/**
 * Creates an in-app notification for a user
 */
const createNotification = async (userId, message, type = 'info', conn = null) => {
  try {
    const db = conn || pool;
    await db.query(
      `INSERT INTO notifications (user_id, message, notification_type, is_read) VALUES (?, ?, ?, false)`,
      [userId, message, type]
    );
  } catch (error) {
    console.error('[Notification Helper] Failed to create notification:', error.message);
  }
};

/**
 * Helper to build SQL WHERE clause dynamically
 */
const buildWhereClause = (filters) => {
  const conditions = [];
  const params = [];

  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== '') {
      conditions.push(key);
      if (Array.isArray(value)) {
        params.push(...value);
      } else {
        params.push(value);
      }
    }
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return { whereSql, params };
};

module.exports = {
  createNotification,
  buildWhereClause
};
