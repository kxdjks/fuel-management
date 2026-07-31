const User = require('../models/User');
const bcrypt = require('bcryptjs');

// @desc    Get all users
// @route   GET /api/users
// @access  Private/Admin
const getUsers = async (req, res) => {
  try {
    const { role, stationId, search } = req.query;
    
    // Build query
    const query = {};
    if (role) query.role = role;
    if (stationId) query.stationId = stationId;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { driverId: { $regex: search, $options: 'i' } },
        { rfidCard: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .populate('stationId', 'name code')
      .select('-password');

    res.json({
      success: true,
      data: users,
      count: users.length
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private/Admin
const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('stationId', 'name code')
      .select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Create user
// @route   POST /api/users
// @access  Private/Admin
const createUser = async (req, res) => {
  try {
    const { name, email, password, phone, role, driverId, rfidCard, pinCode, stationId } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ 
      $or: [{ email }, { driverId }, { rfidCard }] 
    });
    
    if (userExists) {
      return res.status(400).json({ 
        message: 'User already exists with this email, driver ID, or RFID card' 
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role: role || 'driver',
      driverId,
      rfidCard,
      pinCode,
      stationId
    });

    res.status(201).json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private/Admin
const updateUser = async (req, res) => {
  try {
    const { name, email, phone, role, driverId, rfidCard, pinCode, stationId, isActive } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update fields
    if (name) user.name = name;
    if (email) user.email = email;
    if (phone) user.phone = phone;
    if (role) user.role = role;
    if (driverId) user.driverId = driverId;
    if (rfidCard) user.rfidCard = rfidCard;
    if (pinCode !== undefined) user.pinCode = pinCode;
    if (stationId) user.stationId = stationId;
    if (isActive !== undefined) user.isActive = isActive;

    await user.save();

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private/Admin
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await user.deleteOne();

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all drivers
// @route   GET /api/users/drivers
// @access  Private
const getDrivers = async (req, res) => {
  try {
    const drivers = await User.find({ role: 'driver', isActive: true })
      .populate('stationId', 'name code')
      .select('-password');

    res.json({
      success: true,
      data: drivers
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all operators
// @route   GET /api/users/operators
// @access  Private
const getOperators = async (req, res) => {
  try {
    const operators = await User.find({ 
      role: { $in: ['operator', 'admin'] }, 
      isActive: true 
    })
    .populate('stationId', 'name code')
    .select('-password');

    res.json({
      success: true,
      data: operators
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  getDrivers,
  getOperators
};