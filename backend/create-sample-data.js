const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Transaction = require('./models/Transaction');
const Vehicle = require('./models/Vehicle');
const User = require('./models/User');
const Station = require('./models/Station');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fuel_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const createSampleData = async () => {
  try {
    console.log('🔄 Creating sample data...');
    
    // Check if we have transactions already
    const count = await Transaction.countDocuments();
    if (count > 0) {
      console.log(`✅ Found ${count} existing transactions. Skipping seed.`);
      process.exit(0);
    }
    
    // Get station
    let station = await Station.findOne({});
    if (!station) {
      console.log('Creating station...');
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
      console.log('✅ Station created');
    }
    
    // Get vehicle
    let vehicle = await Vehicle.findOne({});
    if (!vehicle) {
      console.log('Creating vehicle...');
      vehicle = await Vehicle.create({
        registrationNumber: 'ABC-1234',
        make: 'Toyota',
        model: 'Camry',
        year: 2020,
        fuelType: 'petrol',
        tankCapacity: 60,
        currentFuelLevel: 30,
        mileage: 45000,
        isActive: true
      });
      console.log('✅ Vehicle created');
    }
    
    // Get driver
    let driver = await User.findOne({ role: 'driver' });
    if (!driver) {
      console.log('Creating driver...');
      driver = await User.create({
        name: 'John Driver',
        email: 'driver@example.com',
        password: 'driver123',
        phone: '+1-555-0003',
        role: 'driver',
        driverId: 'DRV001',
        isActive: true
      });
      console.log('✅ Driver created');
    }
    
    // Get operator
    let operator = await User.findOne({ role: { $in: ['admin', 'operator'] } });
    if (!operator) {
      console.log('Creating operator...');
      operator = await User.create({
        name: 'Admin User',
        email: 'admin@example.com',
        password: 'admin123',
        phone: '+1-555-0001',
        role: 'admin',
        isActive: true
      });
      console.log('✅ Operator created');
    }
    
    // Create sample transactions
    const transactions = [];
    const fuelTypes = ['petrol', 'diesel'];
    const quantities = [20, 30, 40, 45, 50, 55, 60];
    
    for (let i = 0; i < 15; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      
      const fuelType = fuelTypes[i % 2];
      const quantity = quantities[i % quantities.length];
      const price = fuelType === 'petrol' ? 1.20 : 1.10;
      
      transactions.push({
        stationId: station._id,
        vehicleId: vehicle._id,
        driverId: driver._id,
        operatorId: operator._id,
        fuelType: fuelType,
        quantity: quantity,
        unitPrice: price,
        totalAmount: quantity * price,
        vehicleMileage: 10000 + i * 100,
        fuelLevelBefore: 20 + i % 30,
        fuelLevelAfter: 20 + i % 30 + quantity,
        paymentMethod: ['cash', 'card', 'account'][i % 3],
        status: 'completed',
        notes: `Transaction ${i + 1}`,
        createdAt: date,
        updatedAt: date
      });
    }
    
    if (transactions.length > 0) {
      await Transaction.insertMany(transactions);
      console.log(`✅ Created ${transactions.length} sample transactions`);
    }
    
    console.log('\n========================================');
    console.log('✅ SAMPLE DATA CREATED SUCCESSFULLY!');
    console.log('========================================');
    console.log(`📊 Total transactions: ${await Transaction.countDocuments()}`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

createSampleData();