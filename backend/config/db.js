const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'hrms_db',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  waitForConnections: true,
  connectionLimit: 15,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000
});

// Test connection helper
pool.getConnection()
  .then((conn) => {
    console.log(`[Database] Successfully connected to MySQL database: ${process.env.DB_NAME || 'hrms_db'}`);
    conn.release();
  })
  .catch((err) => {
    console.error('[Database] MySQL connection error:', err.message);
  });

module.exports = pool;
