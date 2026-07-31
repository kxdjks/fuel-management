const mongoose = require('mongoose');

const fuelInventorySchema = new mongoose.Schema({
  stationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Station',
    required: false
  },
  fuelType: {
    type: String,
    enum: ['petrol', 'diesel'],
    required: true
  },
  currentStock: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  minStockLevel: {
    type: Number,
    required: true,
    default: 100
  },
  maxStockLevel: {
    type: Number,
    required: true,
    default: 1000
  },
  unitPrice: {
    type: Number,
    required: true,
    min: 0,
    default: 1.00
  },
  lastDeliveryDate: {
    type: Date
  },
  lastDeliveryQuantity: {
    type: Number,
    default: 0
  },
  supplier: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('FuelInventory', fuelInventorySchema);