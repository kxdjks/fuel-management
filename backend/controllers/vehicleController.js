const Vehicle = require('../models/Vehicle');
const Transaction = require('../models/Transaction');

// @desc    Get all vehicles
// @route   GET /api/vehicles
// @access  Private
const getVehicles = async (req, res) => {
  try {
    const { stationId, fuelType, isActive, search } = req.query;
    
    // Build query
    const query = {};
    if (stationId) query.stationId = stationId;
    if (fuelType) query.fuelType = fuelType;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    
    if (search) {
      query.$or = [
        { registrationNumber: { $regex: search, $options: 'i' } },
        { make: { $regex: search, $options: 'i' } },
        { model: { $regex: search, $options: 'i' } }
      ];
    }

    const vehicles = await Vehicle.find(query)
      .populate('assignedDriver', 'name driverId phone')
      .populate('stationId', 'name code')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: vehicles,
      count: vehicles.length
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get single vehicle
// @route   GET /api/vehicles/:id
// @access  Private
const getVehicle = async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id)
      .populate('assignedDriver', 'name driverId phone email')
      .populate('stationId', 'name code address');

    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    res.json({
      success: true,
      data: vehicle
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Create vehicle
// @route   POST /api/vehicles
// @access  Private/Admin/Operator
const createVehicle = async (req, res) => {
  try {
    const { 
      registrationNumber, 
      make, 
      model, 
      year, 
      fuelType, 
      tankCapacity, 
      assignedDriver, 
      stationId 
    } = req.body;

    // Check if vehicle exists
    const vehicleExists = await Vehicle.findOne({ registrationNumber });
    if (vehicleExists) {
      return res.status(400).json({ message: 'Vehicle with this registration number already exists' });
    }

    const vehicle = await Vehicle.create({
      registrationNumber,
      make,
      model,
      year,
      fuelType,
      tankCapacity,
      assignedDriver: assignedDriver || null,
      stationId: stationId || req.user.stationId,
      currentFuelLevel: 0
    });

    res.status(201).json({
      success: true,
      data: vehicle
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update vehicle
// @route   PUT /api/vehicles/:id
// @access  Private/Admin/Operator
const updateVehicle = async (req, res) => {
  try {
    const { 
      registrationNumber, 
      make, 
      model, 
      year, 
      fuelType, 
      tankCapacity, 
      currentFuelLevel,
      mileage,
      assignedDriver, 
      stationId,
      isActive,
      lastServiceDate,
      nextServiceDate
    } = req.body;

    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    // Update fields
    if (registrationNumber) vehicle.registrationNumber = registrationNumber;
    if (make) vehicle.make = make;
    if (model) vehicle.model = model;
    if (year) vehicle.year = year;
    if (fuelType) vehicle.fuelType = fuelType;
    if (tankCapacity) vehicle.tankCapacity = tankCapacity;
    if (currentFuelLevel !== undefined) vehicle.currentFuelLevel = currentFuelLevel;
    if (mileage !== undefined) vehicle.mileage = mileage;
    if (assignedDriver !== undefined) vehicle.assignedDriver = assignedDriver;
    if (stationId) vehicle.stationId = stationId;
    if (isActive !== undefined) vehicle.isActive = isActive;
    if (lastServiceDate) vehicle.lastServiceDate = lastServiceDate;
    if (nextServiceDate) vehicle.nextServiceDate = nextServiceDate;

    await vehicle.save();

    res.json({
      success: true,
      data: vehicle
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Delete vehicle
// @route   DELETE /api/vehicles/:id
// @access  Private/Admin
const deleteVehicle = async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    await vehicle.deleteOne();

    res.json({
      success: true,
      message: 'Vehicle deleted successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get vehicles by station
// @route   GET /api/vehicles/station/:stationId
// @access  Private
const getVehiclesByStation = async (req, res) => {
  try {
    const vehicles = await Vehicle.find({ 
      stationId: req.params.stationId,
      isActive: true 
    })
    .populate('assignedDriver', 'name driverId')
    .sort({ registrationNumber: 1 });

    res.json({
      success: true,
      data: vehicles
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get vehicle fuel history
// @route   GET /api/vehicles/:id/fuel-history
// @access  Private
const getVehicleFuelHistory = async (req, res) => {
  try {
    const { limit = 50, startDate, endDate } = req.query;
    
    const query = { vehicleId: req.params.id };
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const transactions = await Transaction.find(query)
      .populate('driverId', 'name driverId')
      .populate('operatorId', 'name')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    // Calculate statistics
    const totalFuel = transactions.reduce((sum, t) => sum + t.quantity, 0);
    const totalCost = transactions.reduce((sum, t) => sum + t.totalAmount, 0);
    const avgFuel = transactions.length > 0 ? totalFuel / transactions.length : 0;

    res.json({
      success: true,
      data: {
        transactions,
        summary: {
          totalTransactions: transactions.length,
          totalFuel,
          totalCost,
          avgFuel
        }
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getVehicles,
  getVehicle,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  getVehiclesByStation,
  getVehicleFuelHistory
};