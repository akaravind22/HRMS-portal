const express = require('express');
const router = express.Router();
const workLogController = require('../controllers/workLogController');
const authenticate = require('../middleware/auth');

router.post('/', authenticate, workLogController.createWorkLog);
router.get('/', authenticate, workLogController.getWorkLogs);
router.get('/:id', authenticate, workLogController.getWorkLogById);
router.put('/:id', authenticate, workLogController.updateWorkLog);
router.delete('/:id', authenticate, workLogController.deleteWorkLog);
router.post('/:id/submit', authenticate, workLogController.submitWorkLog);
router.post('/:id/resubmit', authenticate, workLogController.resubmitWorkLog);

module.exports = router;
