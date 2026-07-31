const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fuel_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const createPlainAdmin = async () => {
  try {
    console.log('========================================');
    console.log('🔧 Creating admin with plain password');
    console.log('========================================\n');
    
    // Delete existing users
    await User.deleteMany({});
    console.log('✅ All users removed');
    
    // Create admin with plain text password
    const admin = new User({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'admin123', // Plain text - temporary!
      phone: '+1-555-0001',
      role: 'admin',
      driverId: 'ADMIN001',
      rfidCard: 'RFID-ADMIN-001',
      pinCode: '1234',
      isActive: true
    });
    
    await admin.save();
    console.log('✅ Admin user created with plain password');
    
    // Create operator
    const operator = new User({
      name: 'Operator User',
      email: 'operator@example.com',
      password: 'operator123',
      phone: '+1-555-0002',
      role: 'operator',
      driverId: 'OP001',
      rfidCard: 'RFID-OP-001',
      pinCode: '5678',
      isActive: true
    });
    
    await operator.save();
    console.log('✅ Operator user created with plain password');
    
    // Create drivers
    const driver1 = new User({
      name: 'John Driver',
      email: 'driver1@example.com',
      password: 'driver123',
      phone: '+1-555-0003',
      role: 'driver',
      driverId: 'DRV001',
      rfidCard: 'RFID-DRV-001',
      pinCode: '1111',
      isActive: true
    });
    
    await driver1.save();
    console.log('✅ Driver 1 created');
    
    const driver2 = new User({
      name: 'Jane Driver',
      email: 'driver2@example.com',
      password: 'driver123',
      phone: '+1-555-0004',
      role: 'driver',
      driverId: 'DRV002',
      rfidCard: 'RFID-DRV-002',
      pinCode: '2222',
      isActive: true
    });
    
    await driver2.save();
    console.log('✅ Driver 2 created');
    
    // Verify
    const users = await User.find({});
    console.log(`\n✅ Total users created: ${users.length}`);
    
    console.log('\n========================================');
    console.log('✅ SETUP COMPLETE!');
    console.log('========================================');
    console.log('\n📋 LOGIN CREDENTIALS:');
    console.log('----------------------------------------');
    console.log('👑 ADMIN:');
    console.log('   Email: admin@example.com');
    console.log('   Password: admin123');
    console.log('----------------------------------------');
    console.log('🔧 OPERATOR:');
    console.log('   Email: operator@example.com');
    console.log('   Password: operator123');
    console.log('----------------------------------------');
    console.log('🚗 DRIVERS:');
    console.log('   Email: driver1@example.com');
    console.log('   Password: driver123');
    console.log('   Email: driver2@example.com');
    console.log('   Password: driver123');
    console.log('========================================');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

createPlainAdmin();