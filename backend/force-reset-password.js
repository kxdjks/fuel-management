const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fuel_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const forceResetPassword = async () => {
  try {
    const email = 'admin@example.com';
    const newPassword = 'admin123';
    
    console.log('🔧 Force resetting password for:', email);
    
    // Find the user
    const user = await User.findOne({ email });
    if (!user) {
      console.log('❌ User not found!');
      
      // Create the user if doesn't exist
      console.log('Creating new admin user...');
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(newPassword, salt);
      
      const newUser = new User({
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
      
      await newUser.save();
      console.log('✅ Admin user created!');
      
      // Verify
      const verifyUser = await User.findOne({ email });
      const verifyMatch = await bcrypt.compare(newPassword, verifyUser.password);
      console.log('Password verification after creation:', verifyMatch);
      
      console.log('\n========================================');
      console.log('✅ SUCCESS!');
      console.log('========================================');
      console.log('Email:', email);
      console.log('Password:', newPassword);
      console.log('========================================');
      
      process.exit(0);
    }
    
    console.log('✅ User found:', user.name);
    
    // Force reset password using bcrypt directly
    console.log('🔄 Resetting password...');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    
    // Update the user
    user.password = hashedPassword;
    await user.save();
    
    console.log('✅ Password updated in database');
    console.log('New hash:', hashedPassword.substring(0, 30) + '...');
    
    // Verify the password works
    console.log('\n🔍 Verifying password...');
    const testUser = await User.findOne({ email });
    const verifyMatch = await bcrypt.compare(newPassword, testUser.password);
    console.log('Password verification result:', verifyMatch);
    
    if (verifyMatch) {
      console.log('\n========================================');
      console.log('✅ PASSWORD RESET SUCCESSFUL!');
      console.log('========================================');
      console.log('Email:', email);
      console.log('Password:', newPassword);
      console.log('========================================');
    } else {
      console.log('\n❌ Password verification failed!');
      
      // Try one more time with different salt rounds
      console.log('🔄 Trying with salt rounds 12...');
      const salt12 = await bcrypt.genSalt(12);
      const hashedPassword12 = await bcrypt.hash(newPassword, salt12);
      user.password = hashedPassword12;
      await user.save();
      
      const verifyMatch2 = await bcrypt.compare(newPassword, user.password);
      console.log('Second verification result:', verifyMatch2);
      
      if (verifyMatch2) {
        console.log('✅ Password fixed with salt rounds 12!');
      } else {
        console.log('❌ Still having issues. Please check your bcrypt installation.');
      }
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

forceResetPassword();