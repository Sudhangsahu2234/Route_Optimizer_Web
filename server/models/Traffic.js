const mongoose = require('mongoose');

const trafficSchema = new mongoose.Schema({
  route: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Route',
    required: true
  },
  segment: {
    startPoint: {
      lat: {
        type: Number,
        required: true,
        min: [-90, 'Latitude must be between -90 and 90'],
        max: [90, 'Latitude must be between -90 and 90']
      },
      lng: {
        type: Number,
        required: true,
        min: [-180, 'Longitude must be between -180 and 180'],
        max: [180, 'Longitude must be between -180 and 180']
      }
    },
    endPoint: {
      lat: {
        type: Number,
        required: true,
        min: [-90, 'Latitude must be between -90 and 90'],
        max: [90, 'Latitude must be between -90 and 90']
      },
      lng: {
        type: Number,
        required: true,
        min: [-180, 'Longitude must be between -180 and 180'],
        max: [180, 'Longitude must be between -180 and 180']
      }
    }
  },
  trafficCondition: {
    type: String,
    enum: ['unknown', 'no_traffic', 'light_traffic', 'moderate_traffic', 'heavy_traffic', 'severe_traffic'],
    default: 'unknown'
  },
  speed: {
    current: {
      type: Number,
      min: [0, 'Speed must be positive']
    },
    normal: {
      type: Number,
      min: [0, 'Normal speed must be positive']
    },
    unit: {
      type: String,
      enum: ['kmh', 'mph'],
      default: 'kmh'
    }
  },
  delay: {
    type: Number,
    default: 0, // Delay in seconds
    min: [0, 'Delay must be non-negative']
  },
  congestionLevel: {
    type: Number,
    min: [0, 'Congestion level must be between 0 and 1'],
    max: [1, 'Congestion level must be between 0 and 1'],
    default: 0
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  source: {
    type: String,
    enum: ['google_maps', 'waze', 'here', 'tomtom', 'manual'],
    default: 'google_maps'
  },
  metadata: {
    roadName: String,
    roadType: {
      type: String,
      enum: ['highway', 'arterial', 'local', 'unknown'],
      default: 'unknown'
    },
    direction: String,
    weatherConditions: String,
    incidentReports: [{
      type: String,
      severity: {
        type: String,
        enum: ['minor', 'moderate', 'major', 'severe']
      },
      description: String,
      reportedAt: Date
    }]
  }
}, {
  timestamps: true
});

// Indexes for better query performance
trafficSchema.index({ route: 1, lastUpdated: -1 });
trafficSchema.index({ 'segment.startPoint': '2dsphere' });
trafficSchema.index({ 'segment.endPoint': '2dsphere' });
trafficSchema.index({ trafficCondition: 1 });
trafficSchema.index({ lastUpdated: 1 });

// Compound index for efficient traffic queries
trafficSchema.index({
  route: 1,
  lastUpdated: -1,
  trafficCondition: 1
});

// Virtual for traffic status
trafficSchema.virtual('status').get(function() {
  const conditions = {
    'no_traffic': 'Clear',
    'light_traffic': 'Light',
    'moderate_traffic': 'Moderate',
    'heavy_traffic': 'Heavy',
    'severe_traffic': 'Severe',
    'unknown': 'Unknown'
  };
  return conditions[this.trafficCondition] || 'Unknown';
});

// Instance method to calculate delay percentage
trafficSchema.methods.getDelayPercentage = function() {
  if (!this.speed.normal || this.speed.current >= this.speed.normal) {
    return 0;
  }
  return Math.round(((this.speed.normal - this.speed.current) / this.speed.normal) * 100);
};

// Instance method to check if traffic data is stale
trafficSchema.methods.isStale = function(maxAgeMinutes = 15) {
  const now = new Date();
  const age = (now - this.lastUpdated) / (1000 * 60); // Age in minutes
  return age > maxAgeMinutes;
};

// Static method to find traffic data for a route
trafficSchema.statics.findByRoute = function(routeId, since = null) {
  const query = { route: routeId };
  if (since) {
    query.lastUpdated = { $gte: since };
  }
  return this.find(query).sort({ lastUpdated: -1 });
};

// Static method to get traffic summary for a route
trafficSchema.statics.getTrafficSummary = async function(routeId) {
  const trafficData = await this.find({ route: routeId }).sort({ lastUpdated: -1 }).limit(10);

  if (trafficData.length === 0) {
    return {
      overallCondition: 'unknown',
      averageDelay: 0,
      averageCongestion: 0,
      lastUpdated: null
    };
  }

  const conditions = trafficData.map(t => t.trafficCondition);
  const delays = trafficData.map(t => t.delay).filter(d => d > 0);
  const congestions = trafficData.map(t => t.congestionLevel);

  // Determine overall condition (most severe condition)
  const conditionPriority = {
    'severe_traffic': 5,
    'heavy_traffic': 4,
    'moderate_traffic': 3,
    'light_traffic': 2,
    'no_traffic': 1,
    'unknown': 0
  };

  const overallCondition = conditions.reduce((worst, current) => {
    return conditionPriority[current] > conditionPriority[worst] ? current : worst;
  }, 'unknown');

  const averageDelay = delays.length > 0 ? delays.reduce((sum, delay) => sum + delay, 0) / delays.length : 0;
  const averageCongestion = congestions.reduce((sum, congestion) => sum + congestion, 0) / congestions.length;

  return {
    overallCondition,
    averageDelay,
    averageCongestion,
    lastUpdated: trafficData[0].lastUpdated,
    dataPoints: trafficData.length
  };
};

// Static method to clean up old traffic data
trafficSchema.statics.cleanupOldData = function(daysOld = 7) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);

  return this.deleteMany({
    lastUpdated: { $lt: cutoffDate }
  });
};

module.exports = mongoose.model('Traffic', trafficSchema);