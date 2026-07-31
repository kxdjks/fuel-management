const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
  registrationNumber: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
  },
  make: {
    type: String,
    required: true
  },
  model: {
    type: String,
    required: true
  },
  year: {
    type: Number,
    required: true
  },
  fuelType: {
    type: String,
    enum: ['petrol', 'diesel', 'electric', 'hybrid'],
    required: true
  },
  tankCapacity: {
    type: Number,
    required: true,
    min: 0
  },
  currentFuelLevel: {
    type: Number,
    default: 0,
    min: 0
  },
  mileage: {
    type: Number,
    default: 0
  },
  assignedDriver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  stationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Station',
    required: false // Change from true to false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastServiceDate: {
    type: Date
  },
  nextServiceDate: {
    type: Date
  },
  totalFuelConsumed: {
    type: Number,
    default: 0
  },
  totalDistance: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index for faster queries
vehicleSchema.index({ registrationNumber: 1, stationId: 1 });

module.exports = mongoose.model('Vehicle', vehicleSchema);