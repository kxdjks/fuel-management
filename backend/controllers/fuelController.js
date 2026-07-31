const FuelInventory = require('../models/FuelInventory');
const Transaction = require('../models/Transaction');
const Vehicle = require('../models/Vehicle');
const User = require('../models/User');
const Station = require('../models/Station');

// @desc    Get fuel inventory for a station
// @route   GET /api/fuel/inventory/:stationId
// @access  Private
const getInventory = async (req, res) => {
  try {
    const { stationId } = req.params;
    
    // Check access
    if (req.user.role !== 'admin' && 
        req.user.stationId?.toString() !== stationId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const inventory = await FuelInventory.find({ stationId });
    res.json({
      success: true,
      data: inventory
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update fuel inventory
// @route   PUT /api/fuel/inventory/:id
// @access  Private (Admin/Operator)
const updateInventory = async (req, res) => {
  try {
    const { id } = req.params;
    const { currentStock, minStockLevel, maxStockLevel, unitPrice, supplier } = req.body;

    const inventory = await FuelInventory.findById(id);
    if (!inventory) {
      return res.status(404).json({ message: 'Inventory not found' });
    }

    // Check access
    if (req.user.role !== 'admin' && 
        req.user.stationId?.toString() !== inventory.stationId.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Update fields
    if (currentStock !== undefined) inventory.currentStock = currentStock;
    if (minStockLevel !== undefined) inventory.minStockLevel = minStockLevel;
    if (maxStockLevel !== undefined) inventory.maxStockLevel = maxStockLevel;
    if (unitPrice !== undefined) inventory.unitPrice = unitPrice;
    if (supplier !== undefined) inventory.supplier = supplier;

    await inventory.save();

    // Check low stock alert
    let alert = null;
    if (inventory.currentStock <= inventory.minStockLevel) {
      alert = `Low stock alert: ${inventory.fuelType} stock is at ${inventory.currentStock} ${inventory.fuelType === 'petrol' ? 'liters' : 'liters'}`;
    }

    res.json({
      success: true,
      data: inventory,
      alert
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Record fuel dispensing
// @route   POST /api/fuel/dispense
// @access  Private (Operator)
const dispenseFuel = async (req, res) => {
  try {
    const { 
      vehicleId, 
      driverId, 
      fuelType, 
      quantity, 
      vehicleMileage,
      fuelLevelBefore,
      paymentMethod,
      notes,
      rfidUsed 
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

    // Get driver
    const driver = await User.findById(driverId || vehicle.assignedDriver);
    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    // Get station
    const stationId = req.user.stationId || vehicle.stationId;
    const station = await Station.findById(stationId);
    if (!station) {
      return res.status(404).json({ message: 'Station not found' });
    }

    // Get fuel inventory
    const inventory = await FuelInventory.findOne({ stationId, fuelType });
    if (!inventory) {
      return res.status(404).json({ message: 'Fuel inventory not found for this station' });
    }

    // Check stock
    if (inventory.currentStock < quantity) {
      return res.status(400).json({ 
        message: `Insufficient stock. Available: ${inventory.currentStock} ${fuelType === 'petrol' ? 'liters' : 'liters'}` 
      });
    }

    // Calculate total amount
    const totalAmount = quantity * inventory.unitPrice;

    // Create transaction
    const transaction = await Transaction.create({
      stationId,
      vehicleId,
      driverId: driver._id,
      operatorId: req.user._id,
      fuelType,
      quantity,
      unitPrice: inventory.unitPrice,
      totalAmount,
      vehicleMileage: vehicleMileage || vehicle.mileage,
      fuelLevelBefore: fuelLevelBefore || vehicle.currentFuelLevel,
      fuelLevelAfter: (fuelLevelBefore || vehicle.currentFuelLevel) + quantity,
      paymentMethod: paymentMethod || 'account',
      rfidUsed: rfidUsed || false,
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
      vehicle.totalDistance += vehicleMileage - (vehicle.mileage - vehicleMileage);
    }
    await vehicle.save();

    // Check low stock
    let alert = null;
    if (inventory.currentStock <= inventory.minStockLevel) {
      alert = `Low stock alert: ${fuelType} stock is at ${inventory.currentStock} liters`;
    }

    res.status(201).json({
      success: true,
      data: transaction,
      alert,
      remainingStock: inventory.currentStock
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Record fuel delivery
// @route   POST /api/fuel/delivery
// @access  Private (Admin/Operator)
const recordDelivery = async (req, res) => {
  try {
    const { stationId, fuelType, quantity, supplier, unitPrice } = req.body;

    // Validate
    if (!stationId || !fuelType || !quantity || quantity <= 0) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    // Check access
    if (req.user.role !== 'admin' && 
        req.user.stationId?.toString() !== stationId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get inventory
    let inventory = await FuelInventory.findOne({ stationId, fuelType });
    if (!inventory) {
      // Create inventory if not exists
      inventory = await FuelInventory.create({
        stationId,
        fuelType,
        currentStock: 0,
        minStockLevel: 100,
        maxStockLevel: 1000,
        unitPrice: unitPrice || 0,
        supplier: supplier || ''
      });
    }

    // Update inventory
    const previousStock = inventory.currentStock;
    inventory.currentStock += quantity;
    inventory.lastDeliveryDate = new Date();
    inventory.lastDeliveryQuantity = quantity;
    if (supplier) inventory.supplier = supplier;
    if (unitPrice) inventory.unitPrice = unitPrice;
    await inventory.save();

    // Create delivery transaction
    const transaction = await Transaction.create({
      stationId,
      vehicleId: null,
      driverId: null,
      operatorId: req.user._id,
      fuelType,
      quantity,
      unitPrice: unitPrice || inventory.unitPrice,
      totalAmount: quantity * (unitPrice || inventory.unitPrice),
      vehicleMileage: 0,
      fuelLevelBefore: 0,
      fuelLevelAfter: 0,
      transactionType: 'delivery',
      paymentMethod: 'account',
      notes: `Fuel delivery from ${supplier || 'Unknown supplier'}`
    });

    res.status(201).json({
      success: true,
      data: inventory,
      transaction,
      previousStock,
      addedQuantity: quantity
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get fuel usage analytics
// @route   GET /api/fuel/analytics
// @access  Private
const getAnalytics = async (req, res) => {
  try {
    const { stationId, startDate, endDate, vehicleId } = req.query;

    // Build query
    const query = {};
    if (stationId) query.stationId = stationId;
    if (vehicleId) query.vehicleId = vehicleId;
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    // Get transactions
    const transactions = await Transaction.find(query)
      .populate('vehicleId', 'registrationNumber make model fuelType')
      .populate('driverId', 'name driverId')
      .sort({ createdAt: -1 });

    // Calculate statistics
    const totalFuel = transactions.reduce((sum, t) => sum + t.quantity, 0);
    const totalCost = transactions.reduce((sum, t) => sum + t.totalAmount, 0);
    const avgFuelPerTransaction = transactions.length > 0 ? totalFuel / transactions.length : 0;

    // Group by vehicle
    const vehicleStats = {};
    transactions.forEach(t => {
      const key = t.vehicleId?._id?.toString() || 'unknown';
      if (!vehicleStats[key]) {
        vehicleStats[key] = {
          vehicle: t.vehicleId,
          totalFuel: 0,
          totalCost: 0,
          count: 0
        };
      }
      vehicleStats[key].totalFuel += t.quantity;
      vehicleStats[key].totalCost += t.totalAmount;
      vehicleStats[key].count += 1;
    });

    res.json({
      success: true,
      data: {
        summary: {
          totalTransactions: transactions.length,
          totalFuel,
          totalCost,
          avgFuelPerTransaction
        },
        vehicleStats: Object.values(vehicleStats),
        recentTransactions: transactions.slice(0, 50)
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getInventory,
  updateInventory,
  dispenseFuel,
  recordDelivery,
  getAnalytics
};