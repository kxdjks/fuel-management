const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fuel_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const fixUsers = async () => {
  try {
    console.log('🔧 Fixing user passwords...');
    
    // Get all users
    const users = await User.find({});
    console.log(`Found ${users.length} users`);
    
    for (const user of users) {
      // Check if password is already hashed (starts with $2a$ or $2b$)
      if (user.password && !user.password.startsWith('$2a$') && !user.password.startsWith('$2b$')) {
        console.log(`Fixing password for: ${user.email}`);
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(user.password, salt);
        user.password = hashedPassword;
        await user.save();
        console.log(`✅ Fixed: ${user.email}`);
      } else {
        console.log(`✅ Password already hashed for: ${user.email}`);
      }
    }
    
    console.log('\n========================================');
    console.log('✅ All users fixed!');
    console.log('========================================');
    console.log('\n📋 Login Credentials:');
    console.log('----------------------------------------');
    console.log('👑 Admin: admin@example.com / admin123');
    console.log('🔧 Operator: operator@example.com / operator123');
    console.log('🚗 Drivers: driver1@example.com / driver123');
    console.log('----------------------------------------');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

fixUsers();