const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/role');

router.get('/', authenticate, projectController.getProjects);
router.post('/', authenticate, authorize('hr_admin'), projectController.createProject);
router.put('/:id', authenticate, authorize('hr_admin'), projectController.updateProject);

module.exports = router;
