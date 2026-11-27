const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/role');

router.get('/employee', authenticate, dashboardController.getEmployeeDashboard);
router.get('/manager', authenticate, authorize('manager', 'hr_admin'), dashboardController.getManagerDashboard);
router.get('/hr', authenticate, authorize('hr_admin'), dashboardController.getHRDashboard);

module.exports = router;
