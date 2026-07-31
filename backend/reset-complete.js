const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fuel_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const resetComplete = async () => {
  try {
    console.log('🔄 Starting complete reset...\n');
    
    // Delete existing admin
    await User.deleteMany({});
    console.log('✅ All users deleted');
    
    // Create admin with a simple approach
    const plainPassword = 'admin123';
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(plainPassword, salt);
    
    console.log('Plain password:', plainPassword);
    console.log('Hashed password:', hashedPassword);
    console.log('Salt rounds:', 10);
    console.log('Password length:', plainPassword.length);
    console.log('');
    
    // Create admin user
    const admin = new User({
      name: 'Admin User',
      email: 'admin@example.com',
      password: hashedPassword,
      phone: '+1-555-0001',
      role: 'admin',
      driverId: 'ADMIN001',
      rfidCard: 'RFID-ADMIN-001',
      pinCode: '1234',
      isActive: true
    });
    
    await admin.save();
    console.log('✅ Admin user saved to database');
    
    // Test the password immediately
    const testUser = await User.findOne({ email: 'admin@example.com' });
    console.log('\n🔍 Testing password...');
    console.log('Stored hash:', testUser.password);
    
    // Test with bcrypt directly
    const directCompare = await bcrypt.compare('admin123', testUser.password);
    console.log('Direct bcrypt.compare result:', directCompare);
    
    // Test with the model method
    const modelCompare = await testUser.matchPassword('admin123');
    console.log('Model matchPassword result:', modelCompare);
    
    // Test with wrong password
    const wrongCompare = await bcrypt.compare('wrongpassword', testUser.password);
    console.log('Wrong password test:', wrongCompare);
    
    console.log('\n========================================');
    console.log('✅ SETUP COMPLETE!');
    console.log('========================================');
    console.log('\n📋 LOGIN CREDENTIALS:');
    console.log('----------------------------------------');
    console.log('Email: admin@example.com');
    console.log('Password: admin123');
    console.log('----------------------------------------');
    console.log(`\n✅ Login test: ${directCompare ? 'PASSED' : 'FAILED'}`);
    console.log('========================================\n');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

resetComplete();