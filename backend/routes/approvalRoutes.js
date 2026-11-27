const express = require('express');
const router = express.Router();
const approvalController = require('../controllers/approvalController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/role');

router.get('/pending', authenticate, authorize('manager', 'hr_admin'), approvalController.getPendingApprovals);
router.post('/:id/approve', authenticate, authorize('manager', 'hr_admin'), approvalController.approveWorkLog);
router.post('/:id/reject', authenticate, authorize('manager', 'hr_admin'), approvalController.rejectWorkLog);
router.get('/history', authenticate, approvalController.getApprovalHistory);

module.exports = router;
