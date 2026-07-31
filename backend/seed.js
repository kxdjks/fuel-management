const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('./models/User');
const Station = require('./models/Station');
const FuelInventory = require('./models/FuelInventory');
const Vehicle = require('./models/Vehicle');

dotenv.config();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fuel_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB connected for seeding'))
.catch(err => {
  console.error('MongoDB connection error:', err);
  process.exit(1);
});

const seedDatabase = async () => {
  try {
    // Clear existing data (optional)
    // await User.deleteMany({});
    // await Station.deleteMany({});
    // await FuelInventory.deleteMany({});
    // await Vehicle.deleteMany({});

    console.log('Seeding database...');

    // Create a station
    const station = await Station.create({
      name: 'Main Station',
      code: 'MAIN001',
      address: '123 Main Street',
      city: 'New York',
      state: 'NY',
      pincode: '10001',
      phone: '+1-555-0100',
      email: 'main@fuelstation.com',
      isActive: true,
      openingTime: '06:00',
      closingTime: '22:00'
    });

    console.log('Station created:', station.name);

    // Create admin user
    const adminPassword = await bcrypt.hash('admin123', 10);
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: adminPassword,
      phone: '+1-555-0001',
      role: 'admin',
      driverId: 'ADMIN001',
      rfidCard: 'RFID-ADMIN-001',
      pinCode: '1234',
      stationId: station._id,
      isActive: true
    });

    console.log('Admin user created:');
    console.log('Email: admin@example.com');
    console.log('Password: admin123');

    // Create operator user
    const operatorPassword = await bcrypt.hash('operator123', 10);
    const operator = await User.create({
      name: 'Operator User',
      email: 'operator@example.com',
      password: operatorPassword,
      phone: '+1-555-0002',
      role: 'operator',
      driverId: 'OP001',
      rfidCard: 'RFID-OP-001',
      pinCode: '5678',
      stationId: station._id,
      isActive: true
    });

    console.log('Operator user created:');
    console.log('Email: operator@example.com');
    console.log('Password: operator123');

    // Create driver users
    const driver1Password = await bcrypt.hash('driver123', 10);
    const driver1 = await User.create({
      name: 'John Driver',
      email: 'driver1@example.com',
      password: driver1Password,
      phone: '+1-555-0003',
      role: 'driver',
      driverId: 'DRV001',
      rfidCard: 'RFID-DRV-001',
      pinCode: '1111',
      stationId: station._id,
      isActive: true
    });

    const driver2Password = await bcrypt.hash('driver123', 10);
    const driver2 = await User.create({
      name: 'Jane Driver',
      email: 'driver2@example.com',
      password: driver2Password,
      phone: '+1-555-0004',
      role: 'driver',
      driverId: 'DRV002',
      rfidCard: 'RFID-DRV-002',
      pinCode: '2222',
      stationId: station._id,
      isActive: true
    });

    console.log('Driver users created:');
    console.log('Email: driver1@example.com, Password: driver123');
    console.log('Email: driver2@example.com, Password: driver123');

    // Create fuel inventory
    const petrolInventory = await FuelInventory.create({
      stationId: station._id,
      fuelType: 'petrol',
      currentStock: 5000,
      minStockLevel: 500,
      maxStockLevel: 10000,
      unitPrice: 1.20,
      supplier: 'PetrolCo Ltd',
      lastDeliveryDate: new Date(),
      lastDeliveryQuantity: 2000
    });

    const dieselInventory = await FuelInventory.create({
      stationId: station._id,
      fuelType: 'diesel',
      currentStock: 3000,
      minStockLevel: 400,
      maxStockLevel: 8000,
      unitPrice: 1.10,
      supplier: 'DieselCo Ltd',
      lastDeliveryDate: new Date(),
      lastDeliveryQuantity: 1500
    });

    console.log('Fuel inventory created:');
    console.log(`Petrol: ${petrolInventory.currentStock} liters at $${petrolInventory.unitPrice}/L`);
    console.log(`Diesel: ${dieselInventory.currentStock} liters at $${dieselInventory.unitPrice}/L`);

    // Create vehicles
    const vehicle1 = await Vehicle.create({
      registrationNumber: 'ABC-1234',
      make: 'Toyota',
      model: 'Camry',
      year: 2020,
      fuelType: 'petrol',
      tankCapacity: 60,
      currentFuelLevel: 30,
      mileage: 45000,
      assignedDriver: driver1._id,
      stationId: station._id,
      isActive: true,
      totalFuelConsumed: 0,
      totalDistance: 0
    });

    const vehicle2 = await Vehicle.create({
      registrationNumber: 'XYZ-5678',
      make: 'Ford',
      model: 'F-150',
      year: 2021,
      fuelType: 'diesel',
      tankCapacity: 80,
      currentFuelLevel: 40,
      mileage: 32000,
      assignedDriver: driver2._id,
      stationId: station._id,
      isActive: true,
      totalFuelConsumed: 0,
      totalDistance: 0
    });

    console.log('Vehicles created:');
    console.log(`${vehicle1.registrationNumber} - ${vehicle1.make} ${vehicle1.model}`);
    console.log(`${vehicle2.registrationNumber} - ${vehicle2.make} ${vehicle2.model}`);

    console.log('\n========================================');
    console.log('✅ Database seeded successfully!');
    console.log('========================================');
    console.log('\n📋 Login Credentials:');
    console.log('----------------------------------------');
    console.log('👑 Admin:');
    console.log('   Email: admin@example.com');
    console.log('   Password: admin123');
    console.log('----------------------------------------');
    console.log('🔧 Operator:');
    console.log('   Email: operator@example.com');
    console.log('   Password: operator123');
    console.log('----------------------------------------');
    console.log('🚗 Drivers:');
    console.log('   Email: driver1@example.com');
    console.log('   Password: driver123');
    console.log('   Email: driver2@example.com');
    console.log('   Password: driver123');
    console.log('========================================\n');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();