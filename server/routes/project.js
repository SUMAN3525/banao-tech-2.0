const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const auth = require('../middleware/auth');

// All project routes require authentication
router.use(auth);

// @route   GET api/projects
// @desc    Get user projects
// @access  Private
router.get('/', projectController.getProjects);

// @route   POST api/projects
// @desc    Create a new project
// @access  Private
router.post('/', projectController.createProject);

// @route   GET api/projects/:id
// @desc    Get project details by ID
// @access  Private
router.get('/:id', projectController.getProjectById);

// @route   PUT api/projects/:id
// @desc    Update project (files, folders, dependencies)
// @access  Private
router.put('/:id', projectController.updateProject);

// @route   DELETE api/projects/:id
// @desc    Delete project
// @access  Private
router.delete('/:id', projectController.deleteProject);

module.exports = router;
