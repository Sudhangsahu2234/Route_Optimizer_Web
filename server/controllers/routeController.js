const { Client } = require('@googlemaps/google-maps-services-js');
const Route = require('../models/Route');
const Traffic = require('../models/Traffic');
const User = require('../models/User');

const mapsClient = new Client({});

// @desc    Get route between two points
// @route   POST /api/routes/calculate
// @access  Private
const calculateRoute = async (req, res) => {
  try {
    const { origin, destination, waypoints = [], transportMode = 'driving', routeOptions = {} } = req.body;

    if (!origin || !destination) {
      return res.status(400).json({
        success: false,
        error: 'Origin and destination are required'
      });
    }

    // Prepare request for Google Maps API
    const request = {
      origin: typeof origin === 'string' ? origin : `${origin.lat},${origin.lng}`,
      destination: typeof destination === 'string' ? destination : `${destination.lat},${destination.lng}`,
      mode: transportMode,
      key: process.env.GOOGLE_MAPS_API_KEY,
      ...routeOptions
    };

    // Add waypoints if provided
    if (waypoints.length > 0) {
      request.waypoints = waypoints.map(waypoint => ({
        location: typeof waypoint === 'string' ? waypoint : `${waypoint.lat},${waypoint.lng}`,
        stopover: waypoint.stopover !== false
      }));
    }

    // Get route from Google Maps
    const response = await mapsClient.directions({
      params: request
    });

    if (response.data.status !== 'OK') {
      return res.status(400).json({
        success: false,
        error: 'Failed to calculate route',
        details: response.data.error_message
      });
    }

    const route = response.data.routes[0];
    const leg = route.legs[0];

    // Extract route data
    const routeData = {
      user: req.user._id,
      name: req.body.name || `Route from ${leg.start_address} to ${leg.end_address}`,
      description: req.body.description,
      origin: {
        address: leg.start_address,
        coordinates: {
          lat: leg.start_location.lat,
          lng: leg.start_location.lng
        },
        placeId: leg.start_location.place_id
      },
      destination: {
        address: leg.end_address,
        coordinates: {
          lat: leg.end_location.lat,
          lng: leg.end_location.lng
        },
        placeId: leg.end_location.place_id
      },
      waypoints: waypoints.map((waypoint, index) => ({
        address: route.legs[index]?.end_address || waypoint.address,
        coordinates: {
          lat: route.legs[index]?.end_location.lat || waypoint.lat,
          lng: route.legs[index]?.end_location.lng || waypoint.lng
        },
        placeId: route.legs[index]?.end_location.place_id,
        stopover: waypoint.stopover !== false
      })),
      transportMode,
      routeOptions,
      distance: {
        value: leg.distance.value,
        text: leg.distance.text,
        unit: 'metric'
      },
      duration: {
        value: leg.duration.value,
        text: leg.duration.text,
        unit: 'seconds'
      },
      polyline: route.overview_polyline.points,
      bounds: route.bounds,
      steps: leg.steps.map(step => ({
        instruction: step.html_instructions,
        distance: {
          value: step.distance.value,
          text: step.distance.text
        },
        duration: {
          value: step.duration.value,
          text: step.duration.text
        },
        startLocation: {
          lat: step.start_location.lat,
          lng: step.start_location.lng
        },
        endLocation: {
          lat: step.end_location.lat,
          lng: step.end_location.lng
        },
        polyline: step.polyline.points,
        travelMode: step.travel_mode
      })),
      isPublic: req.body.isPublic || false,
      tags: req.body.tags || []
    };

    // Add traffic duration if available
    if (leg.duration_in_traffic) {
      routeData.trafficDuration = {
        value: leg.duration_in_traffic.value,
        text: leg.duration_in_traffic.text,
        unit: 'seconds'
      };
    }

    // Save route to database
    const savedRoute = await Route.create(routeData);

    // Populate user data
    await savedRoute.populate('user', 'name email');

    res.status(201).json({
      success: true,
      message: 'Route calculated successfully',
      data: savedRoute
    });

  } catch (error) {
    console.error('Calculate route error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error calculating route',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get all routes for user
// @route   GET /api/routes
// @access  Private
const getRoutes = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const sort = req.query.sort || '-createdAt';
    const search = req.query.search || '';

    const query = { user: req.user._id };

    // Add search functionality
    if (search) {
      query.$text = { $search: search };
    }

    // Add transport mode filter
    if (req.query.transportMode) {
      query.transportMode = req.query.transportMode;
    }

    // Add public routes filter
    if (req.query.showPublic === 'true') {
      query.$or = [
        { user: req.user._id },
        { isPublic: true }
      ];
    }

    const routes = await Route.find(query)
      .populate('user', 'name email')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const total = await Route.countDocuments(query);

    res.status(200).json({
      success: true,
      data: routes,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalRoutes: total,
        hasNext: page * limit < total,
        hasPrev: page > 1
      }
    });

  } catch (error) {
    console.error('Get routes error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error retrieving routes'
    });
  }
};

// @desc    Get single route
// @route   GET /api/routes/:id
// @access  Private
const getRoute = async (req, res) => {
  try {
    const route = await Route.findById(req.params.id)
      .populate('user', 'name email');

    if (!route) {
      return res.status(404).json({
        success: false,
        error: 'Route not found'
      });
    }

    // Check if user can access this route
    if (route.user._id.toString() !== req.user._id.toString() && !route.isPublic) {
      return res.status(403).json({
        success: false,
        error: 'Access denied to this route'
      });
    }

    // Get traffic data for this route
    const trafficSummary = await Traffic.getTrafficSummary(route._id);

    res.status(200).json({
      success: true,
      data: {
        ...route.toObject(),
        trafficSummary
      }
    });

  } catch (error) {
    console.error('Get route error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error retrieving route'
    });
  }
};

// @desc    Update route
// @route   PUT /api/routes/:id
// @access  Private
const updateRoute = async (req, res) => {
  try {
    const route = await Route.findById(req.params.id);

    if (!route) {
      return res.status(404).json({
        success: false,
        error: 'Route not found'
      });
    }

    // Check if user owns this route
    if (route.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Access denied to this route'
      });
    }

    const { name, description, isPublic, tags } = req.body;

    // Build update object
    const updateFields = {};
    if (name) updateFields.name = name;
    if (description !== undefined) updateFields.description = description;
    if (isPublic !== undefined) updateFields.isPublic = isPublic;
    if (tags) updateFields.tags = tags;

    updateFields.updatedAt = new Date();

    const updatedRoute = await Route.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    ).populate('user', 'name email');

    res.status(200).json({
      success: true,
      message: 'Route updated successfully',
      data: updatedRoute
    });

  } catch (error) {
    console.error('Update route error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error updating route'
    });
  }
};

// @desc    Delete route
// @route   DELETE /api/routes/:id
// @access  Private
const deleteRoute = async (req, res) => {
  try {
    const route = await Route.findById(req.params.id);

    if (!route) {
      return res.status(404).json({
        success: false,
        error: 'Route not found'
      });
    }

    // Check if user owns this route
    if (route.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Access denied to this route'
      });
    }

    await Route.findByIdAndDelete(req.params.id);

    // Also delete associated traffic data
    await Traffic.deleteMany({ route: req.params.id });

    res.status(200).json({
      success: true,
      message: 'Route deleted successfully'
    });

  } catch (error) {
    console.error('Delete route error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error deleting route'
    });
  }
};

// @desc    Get popular public routes
// @route   GET /api/routes/popular
// @access  Public
const getPopularRoutes = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const routes = await Route.findPopular(limit).populate('user', 'name email');

    res.status(200).json({
      success: true,
      data: routes
    });

  } catch (error) {
    console.error('Get popular routes error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error retrieving popular routes'
    });
  }
};

module.exports = {
  calculateRoute,
  getRoutes,
  getRoute,
  updateRoute,
  deleteRoute,
  getPopularRoutes
};