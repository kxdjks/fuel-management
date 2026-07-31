const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  stationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Station',
    required: false
  },
  vehicleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
    required: true
  },
  driverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  operatorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  fuelType: {
    type: String,
    enum: ['petrol', 'diesel'],
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 0
  },
  unitPrice: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  vehicleMileage: {
    type: Number,
    required: false,
    default: 0
  },
  fuelLevelBefore: {
    type: Number,
    required: false,
    default: 0
  },
  fuelLevelAfter: {
    type: Number,
    required: false,
    default: 0
  },
  transactionType: {
    type: String,
    enum: ['fueling', 'delivery', 'adjustment'],
    default: 'fueling'
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'account', 'rfid'],
    default: 'account'
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'cancelled'],
    default: 'completed'
  },
  notes: {
    type: String,
    default: ''
  },
  rfidUsed: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes for faster queries
transactionSchema.index({ stationId: 1, createdAt: -1 });
transactionSchema.index({ vehicleId: 1, createdAt: -1 });
transactionSchema.index({ driverId: 1, createdAt: -1 });
transactionSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);