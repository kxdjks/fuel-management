const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('./models/User');
const Station = require('./models/Station');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fuel_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const completeReset = async () => {
  try {
    console.log('🔄 Complete database reset...\n');
    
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
    
    // Create admin
    const adminSalt = await bcrypt.genSalt(10);
    const adminHash = await bcrypt.hash('admin123', adminSalt);
    
    await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: adminHash,
      phone: '+1-555-0001',
      role: 'admin',
      driverId: 'ADMIN001',
      rfidCard: 'RFID-ADMIN-001',
      pinCode: '1234',
      stationId: station._id,
      isActive: true
    });
    console.log('✅ Admin created: admin@example.com / admin123');
    
    // Create operator
    const operatorSalt = await bcrypt.genSalt(10);
    const operatorHash = await bcrypt.hash('operator123', operatorSalt);
    
    await User.create({
      name: 'Operator User',
      email: 'operator@example.com',
      password: operatorHash,
      phone: '+1-555-0002',
      role: 'operator',
      driverId: 'OP001',
      rfidCard: 'RFID-OP-001',
      pinCode: '5678',
      stationId: station._id,
      isActive: true
    });
    console.log('✅ Operator created: operator@example.com / operator123');
    
    // Create drivers
    const driverSalt = await bcrypt.genSalt(10);
    const driverHash = await bcrypt.hash('driver123', driverSalt);
    
    await User.create({
      name: 'John Driver',
      email: 'driver1@example.com',
      password: driverHash,
      phone: '+1-555-0003',
      role: 'driver',
      driverId: 'DRV001',
      rfidCard: 'RFID-DRV-001',
      pinCode: '1111',
      stationId: station._id,
      isActive: true
    });
    console.log('✅ Driver 1 created: driver1@example.com / driver123');
    
    await User.create({
      name: 'Jane Driver',
      email: 'driver2@example.com',
      password: driverHash,
      phone: '+1-555-0004',
      role: 'driver',
      driverId: 'DRV002',
      rfidCard: 'RFID-DRV-002',
      pinCode: '2222',
      stationId: station._id,
      isActive: true
    });
    console.log('✅ Driver 2 created: driver2@example.com / driver123');
    
    console.log('\n========================================');
    console.log('✅ COMPLETE RESET SUCCESSFUL!');
    console.log('========================================');
    console.log('\n📋 LOGIN CREDENTIALS:');
    console.log('----------------------------------------');
    console.log('👑 Admin: admin@example.com / admin123');
    console.log('🔧 Operator: operator@example.com / operator123');
    console.log('🚗 Drivers: driver1@example.com / driver123');
    console.log('           driver2@example.com / driver123');
    console.log('----------------------------------------');
    console.log('\n🔑 RFID Login:');
    console.log('   Admin: RFID-ADMIN-001 / PIN: 1234');
    console.log('   Operator: RFID-OP-001 / PIN: 5678');
    console.log('   Driver 1: RFID-DRV-001 / PIN: 1111');
    console.log('   Driver 2: RFID-DRV-002 / PIN: 2222');
    console.log('========================================');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

completeReset();