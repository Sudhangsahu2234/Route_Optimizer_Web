const mongoose = require('mongoose');

const routeSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: [true, 'Route name is required'],
    trim: true,
    maxlength: [100, 'Route name cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  origin: {
    address: {
      type: String,
      required: [true, 'Origin address is required']
    },
    coordinates: {
      lat: {
        type: Number,
        required: [true, 'Origin latitude is required'],
        min: [-90, 'Latitude must be between -90 and 90'],
        max: [90, 'Latitude must be between -90 and 90']
      },
      lng: {
        type: Number,
        required: [true, 'Origin longitude is required'],
        min: [-180, 'Longitude must be between -180 and 180'],
        max: [180, 'Longitude must be between -180 and 180']
      }
    },
    placeId: String
  },
  destination: {
    address: {
      type: String,
      required: [true, 'Destination address is required']
    },
    coordinates: {
      lat: {
        type: Number,
        required: [true, 'Destination latitude is required'],
        min: [-90, 'Latitude must be between -90 and 90'],
        max: [90, 'Latitude must be between -90 and 90']
      },
      lng: {
        type: Number,
        required: [true, 'Destination longitude is required'],
        min: [-180, 'Longitude must be between -180 and 180'],
        max: [180, 'Longitude must be between -180 and 180']
      }
    },
    placeId: String
  },
  waypoints: [{
    address: String,
    coordinates: {
      lat: {
        type: Number,
        min: [-90, 'Latitude must be between -90 and 90'],
        max: [90, 'Latitude must be between -90 and 90']
      },
      lng: {
        type: Number,
        min: [-180, 'Longitude must be between -180 and 180'],
        max: [180, 'Longitude must be between -180 and 180']
      }
    },
    placeId: String,
    stopover: {
      type: Boolean,
      default: true
    }
  }],
  transportMode: {
    type: String,
    enum: ['driving', 'walking', 'bicycling', 'transit'],
    default: 'driving'
  },
  routeOptions: {
    avoidTolls: {
      type: Boolean,
      default: false
    },
    avoidHighways: {
      type: Boolean,
      default: false
    },
    avoidFerries: {
      type: Boolean,
      default: false
    },
    optimizeWaypoints: {
      type: Boolean,
      default: true
    }
  },
  distance: {
    value: {
      type: Number,
      min: [0, 'Distance must be positive']
    },
    text: String,
    unit: {
      type: String,
      enum: ['km', 'm', 'miles'],
      default: 'km'
    }
  },
  duration: {
    value: {
      type: Number,
      min: [0, 'Duration must be positive']
    },
    text: String,
    unit: {
      type: String,
      enum: ['seconds', 'minutes', 'hours'],
      default: 'seconds'
    }
  },
  trafficDuration: {
    value: {
      type: Number,
      min: [0, 'Traffic duration must be positive']
    },
    text: String,
    unit: {
      type: String,
      enum: ['seconds', 'minutes', 'hours'],
      default: 'seconds'
    }
  },
  polyline: {
    type: String,
    required: true
  },
  bounds: {
    northeast: {
      lat: Number,
      lng: Number
    },
    southwest: {
      lat: Number,
      lng: Number
    }
  },
  steps: [{
    instruction: String,
    distance: {
      value: Number,
      text: String
    },
    duration: {
      value: Number,
      text: String
    },
    startLocation: {
      lat: Number,
      lng: Number
    },
    endLocation: {
      lat: Number,
      lng: Number
    },
    polyline: String,
    travelMode: String
  }],
  isPublic: {
    type: Boolean,
    default: false
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  rating: {
    type: Number,
    min: [1, 'Rating must be between 1 and 5'],
    max: [5, 'Rating must be between 1 and 5'],
    default: null
  },
  totalRatings: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for better query performance
routeSchema.index({ user: 1, createdAt: -1 });
routeSchema.index({ 'origin.coordinates': '2dsphere' });
routeSchema.index({ 'destination.coordinates': '2dsphere' });
routeSchema.index({ isPublic: 1, rating: -1 });
routeSchema.index({ tags: 1 });
routeSchema.index({ name: 'text', description: 'text' });

// Virtual for route URL
routeSchema.virtual('url').get(function() {
  return `/routes/${this._id}`;
});

// Instance method to calculate average rating
routeSchema.methods.calculateAverageRating = function() {
  if (this.totalRatings === 0) return 0;
  return (this.rating * this.totalRatings) / this.totalRatings;
};

// Static method to find popular routes
routeSchema.statics.findPopular = function(limit = 10) {
  return this.find({ isPublic: true })
    .sort({ totalRatings: -1, rating: -1 })
    .limit(limit);
};

// Static method to find routes by distance
routeSchema.statics.findByDistance = function(coordinates, maxDistance, limit = 10) {
  return this.find({
    'origin.coordinates': {
      $near: {
        $geometry: coordinates,
        $maxDistance: maxDistance
      }
    }
  }).limit(limit);
};

module.exports = mongoose.model('Route', routeSchema);