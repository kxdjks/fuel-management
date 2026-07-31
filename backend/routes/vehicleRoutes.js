const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Vehicle = require('../models/Vehicle');
const User = require('../models/User');
const Station = require('../models/Station');

// Get all vehicles
router.get('/', protect, async (req, res) => {
  try {
    const { stationId } = req.query;
    const query = {};
    if (stationId && stationId !== 'undefined' && stationId !== 'null') {
      query.stationId = stationId;
    }
    
    const vehicles = await Vehicle.find(query)
      .populate('assignedDriver', 'name driverId phone')
      .sort({ registrationNumber: 1 });
    
    res.json({
      success: true,
      data: vehicles
    });
  } catch (error) {
    console.error('Error fetching vehicles:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single vehicle
router.get('/:id', protect, async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id)
      .populate('assignedDriver', 'name driverId phone');
    
    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }
    
    res.json({
      success: true,
      data: vehicle
    });
  } catch (error) {
    console.error('Error fetching vehicle:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create vehicle - Allow for registration (public) and authenticated users
router.post('/', async (req, res) => {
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

    console.log('📝 Creating vehicle:', req.body);

    const vehicleExists = await Vehicle.findOne({ registrationNumber });
    if (vehicleExists) {
      return res.status(400).json({ message: 'Vehicle with this registration number already exists' });
    }

    if (assignedDriver) {
      const driver = await User.findById(assignedDriver);
      if (!driver) {
        return res.status(404).json({ message: 'Driver not found' });
      }
    }

    let station = await Station.findOne({});
    if (!station) {
      station = await Station.create({
        name: 'Main Station',
        code: 'MAIN001',
        address: '123 Main Street',
        city: 'New York',
        state: 'NY',
        pincode: '10001',
        phone: '+1-555-0100',
        email: 'main@fuelstation.com',
        isActive: true
      });
    }

    const vehicle = await Vehicle.create({
      registrationNumber,
      make,
      model,
      year,
      fuelType,
      tankCapacity: tankCapacity || 60,
      assignedDriver: assignedDriver || null,
      stationId: stationId || station._id,
      currentFuelLevel: 0,
      isActive: true
    });

    const populatedVehicle = await Vehicle.findById(vehicle._id)
      .populate('assignedDriver', 'name driverId');

    if (global.emitUpdate) {
      global.emitUpdate('new-vehicle', {
        vehicle: populatedVehicle,
        message: `New vehicle registered: ${registrationNumber}`
      });
      global.emitUpdate('dashboard-update', {
        type: 'vehicle',
        data: populatedVehicle
      });
    }

    res.status(201).json({
      success: true,
      data: vehicle
    });
  } catch (error) {
    console.error('Error creating vehicle:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// UPDATE vehicle - Fixed route
router.put('/:id', protect, authorize('admin', 'operator'), async (req, res) => {
  try {
    const { id } = req.params;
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
      isActive
    } = req.body;

    console.log('📝 Updating vehicle:', id, req.body);

    const vehicle = await Vehicle.findById(id);
    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    // Check if registration number is being changed and if it already exists
    if (registrationNumber && registrationNumber !== vehicle.registrationNumber) {
      const existingVehicle = await Vehicle.findOne({ registrationNumber });
      if (existingVehicle) {
        return res.status(400).json({ message: 'Vehicle with this registration number already exists' });
      }
      vehicle.registrationNumber = registrationNumber;
    }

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

    await vehicle.save();

    const updatedVehicle = await Vehicle.findById(vehicle._id)
      .populate('assignedDriver', 'name driverId phone');

    // Emit real-time update
    if (global.emitUpdate) {
      global.emitUpdate('vehicle-updated', {
        vehicle: updatedVehicle,
        message: `Vehicle ${updatedVehicle.registrationNumber} updated`
      });
    }

    res.json({
      success: true,
      data: updatedVehicle
    });
  } catch (error) {
    console.error('Error updating vehicle:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete vehicle
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    await vehicle.deleteOne();
    
    if (global.emitUpdate) {
      global.emitUpdate('vehicle-deleted', {
        vehicleId: req.params.id,
        message: `Vehicle ${vehicle.registrationNumber} was removed`
      });
    }
    
    res.json({
      success: true,
      message: 'Vehicle deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting vehicle:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;