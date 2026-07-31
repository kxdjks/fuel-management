const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const User = require('../models/User');

// Get all users - Admin only
router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { role, stationId, search } = req.query;
    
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
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: users,
      count: users.length
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all drivers - Works for both admin and operator
router.get('/drivers', protect, async (req, res) => {
  try {
    console.log('🔍 Fetching all drivers...');
    
    // Get ALL drivers regardless of station or any other filter
    const drivers = await User.find({ 
      role: 'driver'
    })
    .select('-password')
    .populate('stationId', 'name code')
    .sort({ name: 1 });
    
    console.log(`✅ Found ${drivers.length} drivers`);
    
    // Log each driver for debugging
    drivers.forEach(driver => {
      console.log(`  - ${driver.name} (${driver.email}) - Role: ${driver.role} - Active: ${driver.isActive}`);
    });
    
    // If no drivers found, return empty array with success
    res.json({
      success: true,
      data: drivers,
      count: drivers.length,
      message: drivers.length === 0 ? 'No drivers found' : 'Drivers retrieved successfully'
    });
  } catch (error) {
    console.error('❌ Error fetching drivers:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Get active drivers only
router.get('/drivers/active', protect, async (req, res) => {
  try {
    console.log('🔍 Fetching active drivers...');
    
    const drivers = await User.find({ 
      role: 'driver',
      isActive: true
    })
    .select('-password')
    .populate('stationId', 'name code')
    .sort({ name: 1 });
    
    console.log(`✅ Found ${drivers.length} active drivers`);
    
    res.json({
      success: true,
      data: drivers,
      count: drivers.length
    });
  } catch (error) {
    console.error('❌ Error fetching active drivers:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Get all operators - Protected
router.get('/operators', protect, async (req, res) => {
  try {
    const operators = await User.find({ 
      role: { $in: ['operator', 'admin'] }, 
      isActive: true 
    })
    .select('-password')
    .populate('stationId', 'name code');
    
    res.json({
      success: true,
      data: operators
    });
  } catch (error) {
    console.error('Error fetching operators:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single user - Admin only
router.get('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('stationId', 'name code');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create user - Admin only
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { name, email, password, phone, role, driverId, rfidCard, pinCode, stationId } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ $or: [{ email }, { driverId }, { rfidCard }] });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email, driver ID, or RFID card' });
    }

    // Validate password
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const user = await User.create({
      name,
      email,
      password,
      phone,
      role: role || 'driver',
      driverId: driverId || null,
      rfidCard: rfidCard || null,
      pinCode: pinCode || '',
      stationId: stationId || null,
      isActive: true
    });

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(201).json({
      success: true,
      data: userResponse
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update user - Admin only
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const { name, email, phone, role, driverId, rfidCard, pinCode, stationId, isActive, password } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update fields
    if (name) user.name = name;
    if (email) user.email = email;
    if (phone) user.phone = phone;
    if (role) user.role = role;
    if (driverId !== undefined) user.driverId = driverId || null;
    if (rfidCard !== undefined) user.rfidCard = rfidCard || null;
    if (pinCode !== undefined) user.pinCode = pinCode || '';
    if (stationId !== undefined) user.stationId = stationId || null;
    if (isActive !== undefined) user.isActive = isActive;
    
    // Update password if provided
    if (password && password.length >= 6) {
      user.password = password;
    } else if (password && password.length > 0 && password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    await user.save();

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.json({
      success: true,
      data: userResponse
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete user - Admin only
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent deleting yourself
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot delete your own account' });
    }

    await user.deleteOne();

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;