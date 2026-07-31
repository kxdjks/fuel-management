const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fuel_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const resetAllPasswords = async () => {
  try {
    console.log('🔧 Resetting all user passwords...\n');
    
    const users = await User.find({});
    console.log(`Found ${users.length} users\n`);
    
    for (const user of users) {
      let newPassword = '';
      
      if (user.email === 'admin@example.com') {
        newPassword = 'admin123';
      } else if (user.email === 'operator@example.com') {
        newPassword = 'operator123';
      } else if (user.email === 'driver1@example.com' || user.email === 'driver2@example.com') {
        newPassword = 'driver123';
      } else {
        // For other users, use 'password123'
        newPassword = 'password123';
      }
      
      console.log(`🔄 Resetting password for: ${user.email}`);
      console.log(`   New password: ${newPassword}`);
      
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(newPassword, salt);
      user.password = hashedPassword;
      await user.save();
      
      console.log(`   ✅ Password reset for: ${user.email}\n`);
    }
    
    console.log('========================================');
    console.log('✅ ALL PASSWORDS RESET!');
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

resetAllPasswords();