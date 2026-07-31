const Station = require('../models/Station');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const FuelInventory = require('../models/FuelInventory');
const Transaction = require('../models/Transaction');

// @desc    Get all stations
// @route   GET /api/stations
// @access  Private
const getStations = async (req, res) => {
  try {
    const { isActive, search } = req.query;
    
    const query = {};
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } }
      ];
    }

    const stations = await Station.find(query)
      .populate('manager', 'name email phone')
      .sort({ name: 1 });

    res.json({
      success: true,
      data: stations,
      count: stations.length
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get single station
// @route   GET /api/stations/:id
// @access  Private
const getStation = async (req, res) => {
  try {
    const station = await Station.findById(req.params.id)
      .populate('manager', 'name email phone');

    if (!station) {
      return res.status(404).json({ message: 'Station not found' });
    }

    res.json({
      success: true,
      data: station
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Create station
// @route   POST /api/stations
// @access  Private/Admin
const createStation = async (req, res) => {
  try {
    const { 
      name, code, address, city, state, pincode, 
      phone, email, manager, openingTime, closingTime 
    } = req.body;

    // Check if station exists
    const stationExists = await Station.findOne({ $or: [{ name }, { code }] });
    if (stationExists) {
      return res.status(400).json({ message: 'Station with this name or code already exists' });
    }

    const station = await Station.create({
      name,
      code: code.toUpperCase(),
      address,
      city,
      state,
      pincode,
      phone,
      email,
      manager: manager || null,
      openingTime: openingTime || '06:00',
      closingTime: closingTime || '22:00'
    });

    res.status(201).json({
      success: true,
      data: station
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update station
// @route   PUT /api/stations/:id
// @access  Private/Admin
const updateStation = async (req, res) => {
  try {
    const { 
      name, code, address, city, state, pincode, 
      phone, email, manager, isActive, openingTime, closingTime 
    } = req.body;

    const station = await Station.findById(req.params.id);
    if (!station) {
      return res.status(404).json({ message: 'Station not found' });
    }

    // Update fields
    if (name) station.name = name;
    if (code) station.code = code.toUpperCase();
    if (address) station.address = address;
    if (city) station.city = city;
    if (state) station.state = state;
    if (pincode) station.pincode = pincode;
    if (phone) station.phone = phone;
    if (email) station.email = email;
    if (manager !== undefined) station.manager = manager;
    if (isActive !== undefined) station.isActive = isActive;
    if (openingTime) station.openingTime = openingTime;
    if (closingTime) station.closingTime = closingTime;

    await station.save();

    res.json({
      success: true,
      data: station
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Delete station
// @route   DELETE /api/stations/:id
// @access  Private/Admin
const deleteStation = async (req, res) => {
  try {
    const station = await Station.findById(req.params.id);
    if (!station) {
      return res.status(404).json({ message: 'Station not found' });
    }

    // Check if station has associated data
    const vehicleCount = await Vehicle.countDocuments({ stationId: station._id });
    const userCount = await User.countDocuments({ stationId: station._id });
    const transactionCount = await Transaction.countDocuments({ stationId: station._id });

    if (vehicleCount > 0 || userCount > 0 || transactionCount > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete station with associated data. Please remove all vehicles, users, and transactions first.',
        counts: { vehicles: vehicleCount, users: userCount, transactions: transactionCount }
      });
    }

    await station.deleteOne();

    res.json({
      success: true,
      message: 'Station deleted successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get station statistics
// @route   GET /api/stations/:id/stats
// @access  Private
const getStationStats = async (req, res) => {
  try {
    const stationId = req.params.id;

    const [vehicles, users, inventory, transactions] = await Promise.all([
      Vehicle.countDocuments({ stationId, isActive: true }),
      User.countDocuments({ stationId, isActive: true }),
      FuelInventory.find({ stationId }),
      Transaction.find({ 
        stationId,
        createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
      })
    ]);

    const stats = {
      vehicles: {
        total: vehicles,
        active: vehicles
      },
      users: {
        total: users,
        active: users
      },
      inventory: inventory.map(item => ({
        fuelType: item.fuelType,
        currentStock: item.currentStock,
        minStockLevel: item.minStockLevel,
        maxStockLevel: item.maxStockLevel,
        unitPrice: item.unitPrice,
        isLow: item.currentStock <= item.minStockLevel
      })),
      transactions: {
        total: transactions.length,
        totalFuel: transactions.reduce((sum, t) => sum + t.quantity, 0),
        totalCost: transactions.reduce((sum, t) => sum + t.totalAmount, 0),
        last30Days: transactions.length
      }
    };

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getStations,
  getStation,
  createStation,
  updateStation,
  deleteStation,
  getStationStats
};