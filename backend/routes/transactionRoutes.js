const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Transaction = require('../models/Transaction');
const Vehicle = require('../models/Vehicle');
const User = require('../models/User');
const Station = require('../models/Station');

// Get all transactions with filters
router.get('/', protect, async (req, res) => {
  try {
    const { 
      stationId, 
      vehicleId, 
      driverId, 
      fuelType, 
      startDate, 
      endDate,
      limit = 100,
      page = 1
    } = req.query;

    const query = {};
    if (stationId && stationId !== 'undefined' && stationId !== 'null') {
      query.stationId = stationId;
    }
    if (vehicleId) query.vehicleId = vehicleId;
    if (driverId) query.driverId = driverId;
    if (fuelType) query.fuelType = fuelType;
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate + 'T23:59:59.999Z')
      };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const transactions = await Transaction.find(query)
      .populate('vehicleId', 'registrationNumber make model')
      .populate('driverId', 'name driverId phone')
      .populate('operatorId', 'name email')
      .populate('stationId', 'name code')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Transaction.countDocuments(query);

    res.json({
      success: true,
      data: transactions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Create transaction - with Socket.io emit
router.post('/', protect, authorize('admin', 'operator'), async (req, res) => {
  try {
    const { 
      vehicleId, 
      driverId, 
      fuelType, 
      quantity, 
      unitPrice,
      vehicleMileage,
      fuelLevelBefore,
      paymentMethod,
      notes
    } = req.body;

    // Validate
    if (!vehicleId || !fuelType || !quantity || quantity <= 0) {
      return res.status(400).json({ 
        success: false,
        message: 'Please provide all required fields' 
      });
    }

    // Get vehicle
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) {
      return res.status(404).json({ 
        success: false,
        message: 'Vehicle not found' 
      });
    }

    // Get driver if provided
    let driver = null;
    if (driverId) {
      driver = await User.findById(driverId);
      if (!driver) {
        return res.status(404).json({ 
          success: false,
          message: 'Driver not found' 
        });
      }
    }

    // Calculate total amount
    const price = unitPrice || 0;
    const totalAmount = quantity * price;

    // Create transaction
    const transaction = await Transaction.create({
      stationId: req.user.stationId || null,
      vehicleId: vehicle._id,
      driverId: driver ? driver._id : null,
      operatorId: req.user._id,
      fuelType: fuelType,
      quantity: quantity,
      unitPrice: price,
      totalAmount: totalAmount,
      vehicleMileage: vehicleMileage || 0,
      fuelLevelBefore: fuelLevelBefore || 0,
      fuelLevelAfter: (fuelLevelBefore || 0) + quantity,
      paymentMethod: paymentMethod || 'account',
      notes: notes || '',
      status: 'completed'
    });

    // Populate the transaction with related data for the emit
    const populatedTransaction = await Transaction.findById(transaction._id)
      .populate('vehicleId', 'registrationNumber make model')
      .populate('driverId', 'name driverId')
      .populate('operatorId', 'name email');

    // EMIT REAL-TIME UPDATE - New transaction created
    if (global.emitUpdate) {
      // Emit to all connected clients
      global.emitUpdate('new-transaction', {
        transaction: populatedTransaction,
        message: `New fuel transaction: ${quantity}L ${fuelType} for ${vehicle.registrationNumber}`
      });
      
      // Emit to specific roles
      global.emitUpdate('dashboard-update', {
        type: 'transaction',
        data: populatedTransaction
      });
      
      // If driver is assigned, emit to their room
      if (driverId) {
        global.emitUpdate(`user-${driverId}`, {
          type: 'new-transaction',
          transaction: populatedTransaction
        });
      }
    }

    res.status(201).json({
      success: true,
      data: transaction
    });
  } catch (error) {
    console.error('Error creating transaction:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Delete transaction - with Socket.io emit
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    if (!transaction) {
      return res.status(404).json({ 
        success: false,
        message: 'Transaction not found' 
      });
    }

    await transaction.deleteOne();

    // EMIT REAL-TIME UPDATE - Transaction deleted
    if (global.emitUpdate) {
      global.emitUpdate('transaction-deleted', {
        transactionId: req.params.id,
        message: 'Transaction was deleted'
      });
    }

    res.json({
      success: true,
      message: 'Transaction deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting transaction:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;