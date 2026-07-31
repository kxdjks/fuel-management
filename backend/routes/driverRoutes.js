const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');

// Get next available Driver ID
router.get('/next-driver-id', async (req, res) => {
  try {
    // Find all drivers with valid driver IDs
    const drivers = await User.find({ 
      role: 'driver',
      driverId: { $regex: /^DRV\d+$/ } 
    }).select('driverId');

    let maxNumber = 0;
    
    drivers.forEach(driver => {
      if (driver.driverId) {
        const num = parseInt(driver.driverId.replace('DRV', ''));
        if (num > maxNumber) {
          maxNumber = num;
        }
      }
    });

    const nextNumber = maxNumber + 1;
    const nextDriverId = `DRV${String(nextNumber).padStart(3, '0')}`;

    console.log(`📊 Next Driver ID: ${nextDriverId} (Current max: ${maxNumber})`);

    res.json({
      success: true,
      driverId: nextDriverId,
      number: nextNumber
    });
  } catch (error) {
    console.error('Error generating next driver ID:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Get next available RFID Card
router.get('/next-rfid', async (req, res) => {
  try {
    // Find all users with RFID cards
    const users = await User.find({ 
      rfidCard: { $regex: /^RFID\d+$/ } 
    }).select('rfidCard');

    let maxNumber = 0;
    
    users.forEach(user => {
      if (user.rfidCard) {
        const num = parseInt(user.rfidCard.replace('RFID', ''));
        if (num > maxNumber) {
          maxNumber = num;
        }
      }
    });

    const nextNumber = maxNumber + 1;
    const nextRfid = `RFID${String(nextNumber).padStart(6, '0')}`;

    console.log(`📊 Next RFID: ${nextRfid} (Current max: ${maxNumber})`);

    res.json({
      success: true,
      rfidCard: nextRfid,
      number: nextNumber
    });
  } catch (error) {
    console.error('Error generating next RFID:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Get next available Vehicle Registration Number
router.get('/next-vehicle-reg', async (req, res) => {
  try {
    // Find all vehicles with valid registration numbers
    const vehicles = await Vehicle.find({ 
      registrationNumber: { $regex: /^VH\d+$/ } 
    }).select('registrationNumber');

    let maxNumber = 0;
    
    vehicles.forEach(vehicle => {
      if (vehicle.registrationNumber) {
        const num = parseInt(vehicle.registrationNumber.replace('VH', ''));
        if (num > maxNumber) {
          maxNumber = num;
        }
      }
    });

    const nextNumber = maxNumber + 1;
    const nextRegNumber = `VH${String(nextNumber).padStart(3, '0')}`;

    console.log(`📊 Next Vehicle Registration: ${nextRegNumber} (Current max: ${maxNumber})`);

    res.json({
      success: true,
      registrationNumber: nextRegNumber,
      number: nextNumber
    });
  } catch (error) {
    console.error('Error generating next vehicle registration:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error', 
      error: error.message 
    });
  }
});

module.exports = router;