const express = require('express');
const { param, body, query } = require('express-validator');
const { protect } = require('../middleware/auth');
const {
  getTrafficData,
  updateTrafficData,
  getTrafficSummary,
  cleanupOldTrafficData
} = require('../controllers/trafficController');

const router = express.Router();

// @route   GET /api/traffic/:routeId
// @desc    Get traffic data for a route
// @access  Private
router.get('/:routeId', protect, [
  param('routeId').isMongoId().withMessage('Invalid route ID')
], getTrafficData);

// @route   POST /api/traffic/:routeId/update
// @desc    Update traffic data for a route
// @access  Private
router.post('/:routeId/update', protect, [
  param('routeId').isMongoId().withMessage('Invalid route ID')
], updateTrafficData);

// @route   GET /api/traffic/summary
// @desc    Get traffic summary for all user's routes
// @access  Private
router.get('/summary/all', protect, getTrafficSummary);

// @route   POST /api/traffic/cleanup
// @desc    Clean up old traffic data
// @access  Private
router.post('/cleanup', protect, [
  body('daysOld').optional().isInt({ min: 1, max: 365 }).withMessage('Days old must be between 1 and 365')
], cleanupOldTrafficData);

module.exports = router;