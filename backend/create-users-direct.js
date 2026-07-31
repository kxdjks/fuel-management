const mongoose = require('mongoose');
const crypto = require('crypto');
const dotenv = require('dotenv');
const User = require('./models/User');
const Station = require('./models/Station');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fuel_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

function hashPassword(password) {
  const salt = 'fuelmanagement2024';
  return crypto
    .createHash('sha256')
    .update(password + salt)
    .digest('hex');
}

const createUsersDirect = async () => {
  try {
    console.log('🔄 Creating users directly...\n');
    
    // Clear all users
    await User.deleteMany({});
    console.log('✅ All users removed');
    
    // Create or get station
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
      console.log('✅ Station created');
    }
    
    // Create admin with hashed password
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'admin123', // This will be hashed by pre-save
      phone: '+1-555-0001',
      role: 'admin',
      driverId: 'ADMIN001',
      rfidCard: 'RFID-ADMIN-001',
      pinCode: '1234',
      stationId: station._id,
      isActive: true
    });
    console.log('✅ Admin created:', admin.email);
    console.log('   Password hash:', admin.password);
    
    // Create operator
    const operator = await User.create({
      name: 'Operator User',
      email: 'operator@example.com',
      password: 'operator123',
      phone: '+1-555-0002',
      role: 'operator',
      driverId: 'OP001',
      rfidCard: 'RFID-OP-001',
      pinCode: '5678',
      stationId: station._id,
      isActive: true
    });
    console.log('✅ Operator created:', operator.email);
    
    // Create drivers
    const driver1 = await User.create({
      name: 'John Driver',
      email: 'driver1@example.com',
      password: 'driver123',
      phone: '+1-555-0003',
      role: 'driver',
      driverId: 'DRV001',
      rfidCard: 'RFID-DRV-001',
      pinCode: '1111',
      stationId: station._id,
      isActive: true
    });
    console.log('✅ Driver 1 created:', driver1.email);
    
    const driver2 = await User.create({
      name: 'Jane Driver',
      email: 'driver2@example.com',
      password: 'driver123',
      phone: '+1-555-0004',
      role: 'driver',
      driverId: 'DRV002',
      rfidCard: 'RFID-DRV-002',
      pinCode: '2222',
      stationId: station._id,
      isActive: true
    });
    console.log('✅ Driver 2 created:', driver2.email);
    
    // Test password verification
    console.log('\n🔍 Testing password verification:');
    const testAdmin = await User.findOne({ email: 'admin@example.com' });
    const testMatch = testAdmin.matchPassword('admin123');
    console.log(`  Admin password "admin123" matches: ${testMatch}`);
    console.log(`  Admin password hash: ${testAdmin.password}`);
    
    const testOperator = await User.findOne({ email: 'operator@example.com' });
    const testMatch2 = testOperator.matchPassword('operator123');
    console.log(`  Operator password "operator123" matches: ${testMatch2}`);
    
    console.log('\n========================================');
    console.log('✅ USERS CREATED SUCCESSFULLY!');
    console.log('========================================');
    console.log('\n📋 LOGIN CREDENTIALS:');
    console.log('----------------------------------------');
    console.log('👑 Admin: admin@example.com / admin123');
    console.log('🔧 Operator: operator@example.com / operator123');
    console.log('🚗 Drivers: driver1@example.com / driver123');
    console.log('           driver2@example.com / driver123');
    console.log('----------------------------------------');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

createUsersDirect();