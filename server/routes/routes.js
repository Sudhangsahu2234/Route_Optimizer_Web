const express = require('express');
const { body, param, query } = require('express-validator');
const { protect, optionalAuth } = require('../middleware/auth');
const {
  calculateRoute,
  getRoutes,
  getRoute,
  updateRoute,
  deleteRoute,
  getPopularRoutes
} = require('../controllers/routeController');

const router = express.Router();

// Validation rules
const calculateRouteValidation = [
  body('origin').notEmpty().withMessage('Origin is required'),
  body('destination').notEmpty().withMessage('Destination is required'),
  body('transportMode').optional().isIn(['driving', 'walking', 'bicycling', 'transit']).withMessage('Invalid transport mode'),
  body('name').optional().isLength({ min: 1, max: 100 }).withMessage('Route name must be between 1 and 100 characters'),
  body('isPublic').optional().isBoolean().withMessage('isPublic must be a boolean'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('tags.*').optional().isString().withMessage('Each tag must be a string')
];

const updateRouteValidation = [
  param('id').isMongoId().withMessage('Invalid route ID'),
  body('name').optional().isLength({ min: 1, max: 100 }).withMessage('Route name must be between 1 and 100 characters'),
  body('isPublic').optional().isBoolean().withMessage('isPublic must be a boolean'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('tags.*').optional().isString().withMessage('Each tag must be a string')
];

const getRoutesValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('sort').optional().isIn(['createdAt', '-createdAt', 'name', '-name', 'distance', '-distance']).withMessage('Invalid sort parameter'),
  query('transportMode').optional().isIn(['driving', 'walking', 'bicycling', 'transit']).withMessage('Invalid transport mode'),
  query('showPublic').optional().isBoolean().withMessage('showPublic must be a boolean')
];

// @route   POST /api/routes/calculate
// @desc    Calculate route between two points
// @access  Private
router.post('/calculate', protect, calculateRouteValidation, calculateRoute);

// @route   GET /api/routes
// @desc    Get all routes for user
// @access  Private
router.get('/', protect, getRoutesValidation, getRoutes);

// @route   GET /api/routes/:id
// @desc    Get single route
// @access  Private
router.get('/:id', protect, param('id').isMongoId(), getRoute);

// @route   PUT /api/routes/:id
// @desc    Update route
// @access  Private
router.put('/:id', protect, updateRouteValidation, updateRoute);

// @route   DELETE /api/routes/:id
// @desc    Delete route
// @access  Private
router.delete('/:id', protect, param('id').isMongoId(), deleteRoute);

// @route   GET /api/routes/popular
// @desc    Get popular public routes
// @access  Public
router.get('/public/popular', optionalAuth, [
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
], getPopularRoutes);

module.exports = router;