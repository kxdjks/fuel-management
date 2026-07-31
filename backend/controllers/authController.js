const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '30d'
  });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    console.log('📝 Registration attempt:', req.body);
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, password, phone, role, driverId, rfidCard, pinCode, stationId } = req.body;

    // Check if user exists - check all possible unique fields
    const userExists = await User.findOne({ 
      $or: [
        { email: email.toLowerCase() }, 
        { driverId: driverId }, 
        { rfidCard: rfidCard }
      ] 
    });
    
    if (userExists) {
      let message = 'User already exists';
      if (userExists.email === email.toLowerCase()) message = 'Email already registered';
      else if (userExists.driverId === driverId) message = 'Driver ID already exists';
      else if (userExists.rfidCard === rfidCard) message = 'RFID Card already in use';
      
      console.log('❌ User exists:', message);
      return res.status(400).json({ message });
    }

    // Create user
    const user = new User({
      name,
      email: email.toLowerCase(),
      password: password,
      phone,
      role: role || 'driver',
      driverId: driverId || null,
      rfidCard: rfidCard || null,
      pinCode: pinCode || '',
      stationId: stationId || null,
      isActive: true
    });
    
    await user.save();

    console.log('✅ User created:', user.email);

    // EMIT REAL-TIME UPDATE - New driver registered
    if (global.emitUpdate) {
      global.emitUpdate('new-driver', {
        driver: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          driverId: user.driverId,
          rfidCard: user.rfidCard
        },
        message: `New driver registered: ${user.name}`
      });
      
      global.emitUpdate('dashboard-update', {
        type: 'driver',
        data: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      });
    }

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        driverId: user.driverId,
        rfidCard: user.rfidCard,
        stationId: user.stationId
      }
    });
  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
};
// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log('🔐 Login attempt for:', email);

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      console.log('❌ User not found:', email);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    console.log('✅ User found:', user.email);
    console.log('User role:', user.role);
    console.log('Stored password hash:', user.password);

    const isMatch = user.matchPassword(password);
    console.log('Password match result:', isMatch);

    if (!isMatch) {
      console.log('❌ Password does not match');
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(401).json({ message: 'Account is deactivated' });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        driverId: user.driverId,
        rfidCard: user.rfidCard,
        stationId: user.stationId
      }
    });
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate('stationId', 'name code');
    
    res.json({
      success: true,
      user
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    RFID Login
// @route   POST /api/auth/rfid-login
// @access  Public
const rfidLogin = async (req, res) => {
  try {
    const { rfidCard, pinCode } = req.body;

    if (!rfidCard) {
      return res.status(400).json({ message: 'RFID card is required' });
    }

    const user = await User.findOne({ rfidCard });
    if (!user) {
      return res.status(401).json({ message: 'Invalid RFID card' });
    }

    if (!user.isActive) {
      return res.status(401).json({ message: 'Account is deactivated' });
    }

    if (pinCode && user.pinCode && user.pinCode !== pinCode) {
      return res.status(401).json({ message: 'Invalid PIN code' });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        driverId: user.driverId,
        rfidCard: user.rfidCard,
        stationId: user.stationId
      }
    });
  } catch (error) {
    console.error('RFID login error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  register,
  login,
  getMe,
  rfidLogin
};