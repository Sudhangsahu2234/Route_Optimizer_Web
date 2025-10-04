const { Client } = require('@googlemaps/google-maps-services-js');
const Traffic = require('../models/Traffic');
const Route = require('../models/Route');

const mapsClient = new Client({});

// @desc    Get traffic data for a route
// @route   GET /api/traffic/:routeId
// @access  Private
const getTrafficData = async (req, res) => {
  try {
    const route = await Route.findById(req.params.routeId);

    if (!route) {
      return res.status(404).json({
        success: false,
        error: 'Route not found'
      });
    }

    // Check if user can access this route
    if (route.user.toString() !== req.user._id.toString() && !route.isPublic) {
      return res.status(403).json({
        success: false,
        error: 'Access denied to this route'
      });
    }

    // Get traffic summary
    const trafficSummary = await Traffic.getTrafficSummary(route._id);

    // Get recent traffic data
    const recentTraffic = await Traffic.findByRoute(route._id)
      .sort({ lastUpdated: -1 })
      .limit(20);

    res.status(200).json({
      success: true,
      data: {
        routeId: route._id,
        trafficSummary,
        recentTraffic,
        lastUpdated: new Date()
      }
    });

  } catch (error) {
    console.error('Get traffic data error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error retrieving traffic data'
    });
  }
};

// @desc    Update traffic data for a route
// @route   POST /api/traffic/:routeId/update
// @access  Private
const updateTrafficData = async (req, res) => {
  try {
    const route = await Route.findById(req.params.routeId);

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

    // Get traffic data from Google Maps
    const response = await mapsClient.directions({
      params: {
        origin: `${route.origin.coordinates.lat},${route.origin.coordinates.lng}`,
        destination: `${route.destination.coordinates.lat},${route.destination.coordinates.lng}`,
        mode: route.transportMode,
        departure_time: 'now', // Get current traffic
        key: process.env.GOOGLE_MAPS_API_KEY
      }
    });

    if (response.data.status !== 'OK') {
      return res.status(400).json({
        success: false,
        error: 'Failed to get traffic data',
        details: response.data.error_message
      });
    }

    const routeData = response.data.routes[0];
    const leg = routeData.legs[0];

    // Create traffic data entries for each step
    const trafficEntries = [];

    for (let i = 0; i < leg.steps.length; i++) {
      const step = leg.steps[i];

      // Create traffic entry for this segment
      const trafficEntry = {
        route: route._id,
        segment: {
          startPoint: {
            lat: step.start_location.lat,
            lng: step.start_location.lng
          },
          endPoint: {
            lat: step.end_location.lat,
            lng: step.end_location.lng
          }
        },
        trafficCondition: 'unknown', // Default, would need more complex analysis
        speed: {
          current: 0, // Would need to calculate based on traffic
          normal: 0, // Would need historical data
          unit: 'kmh'
        },
        delay: 0,
        congestionLevel: 0,
        lastUpdated: new Date(),
        source: 'google_maps',
        metadata: {
          roadName: '', // Would need to extract from step
          roadType: 'unknown',
          direction: step.html_instructions
        }
      };

      trafficEntries.push(trafficEntry);
    }

    // Save traffic data
    const savedTraffic = await Traffic.insertMany(trafficEntries);

    res.status(200).json({
      success: true,
      message: 'Traffic data updated successfully',
      data: {
        routeId: route._id,
        trafficEntries: savedTraffic.length,
        lastUpdated: new Date()
      }
    });

  } catch (error) {
    console.error('Update traffic data error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error updating traffic data',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get traffic summary for all user's routes
// @route   GET /api/traffic/summary
// @access  Private
const getTrafficSummary = async (req, res) => {
  try {
    // Get all routes for the user
    const routes = await Route.find({ user: req.user._id });

    const trafficSummaries = [];

    for (const route of routes) {
      const trafficSummary = await Traffic.getTrafficSummary(route._id);
      trafficSummaries.push({
        routeId: route._id,
        routeName: route.name,
        ...trafficSummary
      });
    }

    res.status(200).json({
      success: true,
      data: trafficSummaries
    });

  } catch (error) {
    console.error('Get traffic summary error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error retrieving traffic summary'
    });
  }
};

// @desc    Clean up old traffic data
// @route   POST /api/traffic/cleanup
// @access  Private
const cleanupOldTrafficData = async (req, res) => {
  try {
    const daysOld = parseInt(req.body.daysOld) || 7;

    const result = await Traffic.cleanupOldData(daysOld);

    res.status(200).json({
      success: true,
      message: `Cleaned up ${result.deletedCount} old traffic data entries`,
      data: {
        deletedCount: result.deletedCount,
        daysOld
      }
    });

  } catch (error) {
    console.error('Cleanup traffic data error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error cleaning up traffic data'
    });
  }
};

module.exports = {
  getTrafficData,
  updateTrafficData,
  getTrafficSummary,
  cleanupOldTrafficData
};