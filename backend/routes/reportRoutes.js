const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/role');

router.get('/worklogs', authenticate, reportController.getWorkLogReports);
router.get('/employee', authenticate, authorize('manager', 'hr_admin'), reportController.getEmployeeReport);
router.get('/summary', authenticate, reportController.getSummaryReport);
router.get('/export', authenticate, reportController.exportWorkLogsCSV);

module.exports = router;
