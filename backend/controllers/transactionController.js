const Transaction = require('../models/Transaction');
const Vehicle = require('../models/Vehicle');
const User = require('../models/User');
const FuelInventory = require('../models/FuelInventory');

// @desc    Get all transactions
// @route   GET /api/transactions
// @access  Private
const getTransactions = async (req, res) => {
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

    // Build query
    const query = {};
    if (stationId) query.stationId = stationId;
    if (vehicleId) query.vehicleId = vehicleId;
    if (driverId) query.driverId = driverId;
    if (fuelType) query.fuelType = fuelType;
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const transactions = await Transaction.find(query)
      .populate('vehicleId', 'registrationNumber make model')
      .populate('driverId', 'name driverId')
      .populate('operatorId', 'name')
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
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get single transaction
// @route   GET /api/transactions/:id
// @access  Private
const getTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('vehicleId', 'registrationNumber make model fuelType')
      .populate('driverId', 'name driverId phone')
      .populate('operatorId', 'name email')
      .populate('stationId', 'name code address');

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    res.json({
      success: true,
      data: transaction
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Create transaction
// @route   POST /api/transactions
// @access  Private/Admin/Operator
const createTransaction = async (req, res) => {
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
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    // Get vehicle
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    // Get station
    const stationId = req.user.stationId || vehicle.stationId;

    // Get fuel inventory
    const inventory = await FuelInventory.findOne({ stationId, fuelType });
    if (!inventory) {
      return res.status(404).json({ message: 'Fuel inventory not found for this station' });
    }

    // Check stock
    if (inventory.currentStock < quantity) {
      return res.status(400).json({ 
        message: `Insufficient stock. Available: ${inventory.currentStock} liters` 
      });
    }

    // Calculate total amount
    const price = unitPrice || inventory.unitPrice;
    const totalAmount = quantity * price;

    // Create transaction
    const transaction = await Transaction.create({
      stationId,
      vehicleId,
      driverId: driverId || vehicle.assignedDriver,
      operatorId: req.user._id,
      fuelType,
      quantity,
      unitPrice: price,
      totalAmount,
      vehicleMileage: vehicleMileage || vehicle.mileage,
      fuelLevelBefore: fuelLevelBefore || vehicle.currentFuelLevel,
      fuelLevelAfter: (fuelLevelBefore || vehicle.currentFuelLevel) + quantity,
      paymentMethod: paymentMethod || 'account',
      notes: notes || ''
    });

    // Update inventory
    inventory.currentStock -= quantity;
    await inventory.save();

    // Update vehicle
    vehicle.currentFuelLevel += quantity;
    vehicle.totalFuelConsumed += quantity;
    if (vehicleMileage) {
      vehicle.mileage = vehicleMileage;
    }
    await vehicle.save();

    res.status(201).json({
      success: true,
      data: transaction,
      remainingStock: inventory.currentStock
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update transaction
// @route   PUT /api/transactions/:id
// @access  Private/Admin/Operator
const updateTransaction = async (req, res) => {
  try {
    const { status, notes } = req.body;

    const transaction = await Transaction.findById(req.params.id);
    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    if (status) transaction.status = status;
    if (notes) transaction.notes = notes;

    await transaction.save();

    res.json({
      success: true,
      data: transaction
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Delete transaction
// @route   DELETE /api/transactions/:id
// @access  Private/Admin
const deleteTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    await transaction.deleteOne();

    res.json({
      success: true,
      message: 'Transaction deleted successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get transactions by vehicle
// @route   GET /api/transactions/vehicle/:vehicleId
// @access  Private
const getTransactionsByVehicle = async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    
    const transactions = await Transaction.find({ 
      vehicleId: req.params.vehicleId 
    })
    .populate('driverId', 'name driverId')
    .populate('operatorId', 'name')
    .sort({ createdAt: -1 })
    .limit(parseInt(limit));

    res.json({
      success: true,
      data: transactions
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get transactions by driver
// @route   GET /api/transactions/driver/:driverId
// @access  Private
const getTransactionsByDriver = async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    
    const transactions = await Transaction.find({ 
      driverId: req.params.driverId 
    })
    .populate('vehicleId', 'registrationNumber make model')
    .populate('operatorId', 'name')
    .sort({ createdAt: -1 })
    .limit(parseInt(limit));

    res.json({
      success: true,
      data: transactions
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get transactions by station
// @route   GET /api/transactions/station/:stationId
// @access  Private
const getTransactionsByStation = async (req, res) => {
  try {
    const { limit = 100, startDate, endDate } = req.query;
    
    const query = { stationId: req.params.stationId };
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const transactions = await Transaction.find(query)
      .populate('vehicleId', 'registrationNumber make model')
      .populate('driverId', 'name driverId')
      .populate('operatorId', 'name')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: transactions
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get transaction summary
// @route   GET /api/transactions/summary
// @access  Private
const getTransactionSummary = async (req, res) => {
  try {
    const { stationId, startDate, endDate } = req.query;
    
    const query = {};
    if (stationId) query.stationId = stationId;
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const transactions = await Transaction.find(query);

    const summary = {
      totalTransactions: transactions.length,
      totalFuel: transactions.reduce((sum, t) => sum + t.quantity, 0),
      totalCost: transactions.reduce((sum, t) => sum + t.totalAmount, 0),
      byFuelType: {},
      byVehicle: {}
    };

    // Group by fuel type
    transactions.forEach(t => {
      if (!summary.byFuelType[t.fuelType]) {
        summary.byFuelType[t.fuelType] = { quantity: 0, cost: 0, count: 0 };
      }
      summary.byFuelType[t.fuelType].quantity += t.quantity;
      summary.byFuelType[t.fuelType].cost += t.totalAmount;
      summary.byFuelType[t.fuelType].count += 1;
    });

    res.json({
      success: true,
      data: summary
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getTransactionsByVehicle,
  getTransactionsByDriver,
  getTransactionsByStation,
  getTransactionSummary
};