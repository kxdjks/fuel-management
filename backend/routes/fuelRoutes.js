const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const FuelInventory = require('../models/FuelInventory');
const Vehicle = require('../models/Vehicle');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

// Get all fuel inventory (no stationId required)
router.get('/inventory', protect, async (req, res) => {
  try {
    console.log('📊 Fetching all inventory...');
    
    let inventory = await FuelInventory.find({});
    
    console.log(`✅ Found ${inventory.length} inventory items`);
    
    // If no inventory exists, create default
    if (!inventory || inventory.length === 0) {
      console.log('⚠️ No inventory found, creating default...');
      
      const defaultInventory = [
        {
          fuelType: 'petrol',
          currentStock: 5000,
          minStockLevel: 500,
          maxStockLevel: 10000,
          unitPrice: 1.20,
          supplier: 'PetrolCo Ltd'
        },
        {
          fuelType: 'diesel',
          currentStock: 3000,
          minStockLevel: 400,
          maxStockLevel: 8000,
          unitPrice: 1.10,
          supplier: 'DieselCo Ltd'
        }
      ];
      
      inventory = await FuelInventory.insertMany(defaultInventory);
      console.log(`✅ Created ${inventory.length} default inventory items`);
    }
    
    res.json({
      success: true,
      data: inventory
    });
  } catch (error) {
    console.error('❌ Error fetching inventory:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Get fuel inventory for a specific station
router.get('/inventory/:stationId', protect, async (req, res) => {
  try {
    const { stationId } = req.params;
    
    console.log('📊 Fetching inventory for station:', stationId);
    
    let inventory;
    
    // If stationId is provided and valid
    if (stationId && stationId !== 'undefined' && stationId !== 'null' && stationId !== '') {
      inventory = await FuelInventory.find({ stationId });
    } else {
      // Get all inventory
      inventory = await FuelInventory.find({});
    }
    
    // If no inventory exists, create default
    if (!inventory || inventory.length === 0) {
      console.log('⚠️ No inventory found, creating default...');
      
      const defaultInventory = [
        {
          fuelType: 'petrol',
          currentStock: 5000,
          minStockLevel: 500,
          maxStockLevel: 10000,
          unitPrice: 1.20,
          supplier: 'PetrolCo Ltd',
          stationId: stationId || null
        },
        {
          fuelType: 'diesel',
          currentStock: 3000,
          minStockLevel: 400,
          maxStockLevel: 8000,
          unitPrice: 1.10,
          supplier: 'DieselCo Ltd',
          stationId: stationId || null
        }
      ];
      
      inventory = await FuelInventory.insertMany(defaultInventory);
      console.log(`✅ Created ${inventory.length} default inventory items`);
    }
    
    res.json({
      success: true,
      data: inventory
    });
  } catch (error) {
    console.error('❌ Error fetching inventory:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Update fuel inventory
router.put('/inventory/:id', protect, authorize('admin', 'operator'), async (req, res) => {
  try {
    const { id } = req.params;
    const { currentStock, minStockLevel, maxStockLevel, unitPrice, supplier } = req.body;

    const inventory = await FuelInventory.findById(id);
    if (!inventory) {
      return res.status(404).json({ message: 'Inventory not found' });
    }

    if (currentStock !== undefined) inventory.currentStock = currentStock;
    if (minStockLevel !== undefined) inventory.minStockLevel = minStockLevel;
    if (maxStockLevel !== undefined) inventory.maxStockLevel = maxStockLevel;
    if (unitPrice !== undefined) inventory.unitPrice = unitPrice;
    if (supplier !== undefined) inventory.supplier = supplier;

    await inventory.save();

    res.json({
      success: true,
      data: inventory
    });
  } catch (error) {
    console.error('Error updating inventory:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Record fuel dispensing
router.post('/dispense', protect, authorize('admin', 'operator'), async (req, res) => {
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

    console.log('📝 Dispensing fuel with data:', req.body);

    // Validate required fields
    if (!vehicleId) {
      return res.status(400).json({ 
        success: false,
        message: 'Vehicle ID is required' 
      });
    }
    
    if (!fuelType) {
      return res.status(400).json({ 
        success: false,
        message: 'Fuel type is required' 
      });
    }
    
    if (!quantity || quantity <= 0) {
      return res.status(400).json({ 
        success: false,
        message: 'Quantity must be greater than 0' 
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
    console.log('✅ Vehicle found:', vehicle.registrationNumber);

    // Get driver
    let driver = null;
    if (driverId) {
      driver = await User.findById(driverId);
      if (!driver) {
        return res.status(404).json({ 
          success: false,
          message: 'Driver not found' 
        });
      }
      console.log('✅ Driver found:', driver.name);
    }

    // Get fuel inventory
    let inventory = await FuelInventory.findOne({ fuelType });
    if (!inventory) {
      // Create default inventory if not exists
      inventory = await FuelInventory.create({
        fuelType,
        currentStock: 1000,
        minStockLevel: 100,
        maxStockLevel: 2000,
        unitPrice: fuelType === 'petrol' ? 1.20 : 1.10,
        supplier: 'Default Supplier'
      });
      console.log('✅ Created default inventory for:', fuelType);
    }
    console.log('✅ Inventory found - Stock:', inventory.currentStock, 'L');

    // Check stock
    if (inventory.currentStock < quantity) {
      return res.status(400).json({ 
        success: false,
        message: `Insufficient stock. Available: ${inventory.currentStock} liters` 
      });
    }

    // Calculate total amount
    const unitPrice = inventory.unitPrice || 1.00;
    const totalAmount = quantity * unitPrice;
    console.log('💰 Total amount:', totalAmount);

    // Create transaction
    const transactionData = {
      vehicleId: vehicle._id,
      driverId: driver ? driver._id : null,
      operatorId: req.user._id,
      fuelType: fuelType,
      quantity: quantity,
      unitPrice: unitPrice,
      totalAmount: totalAmount,
      vehicleMileage: vehicleMileage || vehicle.mileage || 0,
      fuelLevelBefore: fuelLevelBefore || vehicle.currentFuelLevel || 0,
      fuelLevelAfter: (fuelLevelBefore || vehicle.currentFuelLevel || 0) + quantity,
      paymentMethod: paymentMethod || 'account',
      rfidUsed: rfidUsed || false,
      notes: notes || '',
      status: 'completed',
      transactionType: 'fueling'
    };

    console.log('📝 Creating transaction with data:', transactionData);

    const transaction = await Transaction.create(transactionData);
    console.log('✅ Transaction created:', transaction._id);

    // Update inventory
    inventory.currentStock -= quantity;
    await inventory.save();
    console.log('✅ Inventory updated - Remaining stock:', inventory.currentStock);

    // Update vehicle
    vehicle.currentFuelLevel = (vehicle.currentFuelLevel || 0) + quantity;
    vehicle.totalFuelConsumed = (vehicle.totalFuelConsumed || 0) + quantity;
    if (vehicleMileage) {
      vehicle.mileage = vehicleMileage;
    }
    await vehicle.save();
    console.log('✅ Vehicle updated');

    res.status(201).json({
      success: true,
      data: transaction,
      remainingStock: inventory.currentStock,
      message: 'Fuel dispensed successfully'
    });
  } catch (error) {
    console.error('❌ Error dispensing fuel:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});
// Get fuel analytics
router.get('/analytics', protect, async (req, res) => {
  try {
    const { stationId, startDate, endDate, vehicleId } = req.query;

    const query = {};
    if (stationId && stationId !== 'undefined' && stationId !== 'null') query.stationId = stationId;
    if (vehicleId) query.vehicleId = vehicleId;
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const transactions = await Transaction.find(query)
      .populate('vehicleId', 'registrationNumber make model fuelType')
      .populate('driverId', 'name driverId')
      .sort({ createdAt: -1 })
      .limit(100);

    const totalFuel = transactions.reduce((sum, t) => sum + (t.quantity || 0), 0);
    const totalCost = transactions.reduce((sum, t) => sum + (t.totalAmount || 0), 0);

    res.json({
      success: true,
      data: {
        summary: {
          totalTransactions: transactions.length,
          totalFuel,
          totalCost,
          avgFuelPerTransaction: transactions.length > 0 ? totalFuel / transactions.length : 0
        },
        recentTransactions: transactions.slice(0, 50)
      }
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.json({
      success: true,
      data: {
        summary: {
          totalTransactions: 0,
          totalFuel: 0,
          totalCost: 0,
          avgFuelPerTransaction: 0
        },
        recentTransactions: []
      }
    });
  }
});

// Record fuel delivery
router.post('/delivery', protect, authorize('admin', 'operator'), async (req, res) => {
  try {
    const { fuelType, quantity, supplier, unitPrice } = req.body;

    if (!fuelType || !quantity || quantity <= 0) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    let inventory = await FuelInventory.findOne({ fuelType });
    if (!inventory) {
      inventory = await FuelInventory.create({
        fuelType,
        currentStock: 0,
        minStockLevel: 100,
        maxStockLevel: 2000,
        unitPrice: unitPrice || (fuelType === 'petrol' ? 1.20 : 1.10),
        supplier: supplier || 'Unknown Supplier'
      });
    }

    const previousStock = inventory.currentStock;
    inventory.currentStock += quantity;
    inventory.lastDeliveryDate = new Date();
    inventory.lastDeliveryQuantity = quantity;
    if (supplier) inventory.supplier = supplier;
    if (unitPrice) inventory.unitPrice = unitPrice;
    await inventory.save();

    res.status(201).json({
      success: true,
      data: inventory,
      previousStock,
      addedQuantity: quantity
    });
  } catch (error) {
    console.error('Error recording delivery:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;