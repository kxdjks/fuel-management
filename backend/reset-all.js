const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fuel_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const resetAll = async () => {
  try {
    console.log('========================================');
    console.log('🔄 RESETTING DATABASE');
    console.log('========================================\n');
    
    // Delete all users
    await User.deleteMany({});
    console.log('✅ All users removed');
    
    // Create admin with plain password
    const admin = new User({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'admin123',
      phone: '+1-555-0001',
      role: 'admin',
      driverId: 'ADMIN001',
      rfidCard: 'RFID-ADMIN-001',
      pinCode: '1234',
      isActive: true
    });
    
    await admin.save();
    console.log('✅ Admin user created');
    
    // Verify
    const users = await User.find({});
    console.log(`\n✅ Total users: ${users.length}`);
    
    // Show the admin user
    const adminUser = await User.findOne({ email: 'admin@example.com' });
    console.log('\n📋 Admin user details:');
    console.log('Email:', adminUser.email);
    console.log('Password:', adminUser.password);
    console.log('Role:', adminUser.role);
    
    console.log('\n========================================');
    console.log('✅ RESET COMPLETE!');
    console.log('========================================');
    console.log('\n📋 LOGIN CREDENTIALS:');
    console.log('Email: admin@example.com');
    console.log('Password: admin123');
    console.log('========================================');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

resetAll();