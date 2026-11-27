const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/role');

// Get employees: HR can see all, manager sees assigned
router.get('/', authenticate, authorize('hr_admin', 'manager'), employeeController.getEmployees);
router.get('/:id', authenticate, employeeController.getEmployeeById);

// HR admin operations
router.post('/', authenticate, authorize('hr_admin'), employeeController.createEmployee);
router.put('/:id', authenticate, authorize('hr_admin'), employeeController.updateEmployee);
router.patch('/:id/status', authenticate, authorize('hr_admin'), employeeController.updateStatus);

module.exports = router;
