const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fuel_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const checkUsers = async () => {
  try {
    console.log('🔍 Checking users in database...\n');
    
    const users = await User.find({});
    console.log(`Found ${users.length} users:\n`);
    
    for (const user of users) {
      console.log(`📧 Email: ${user.email}`);
      console.log(`👤 Name: ${user.name}`);
      console.log(`🔑 Role: ${user.role}`);
      console.log(`🔐 Password hash: ${user.password.substring(0, 30)}...`);
      console.log(`✅ Is hashed: ${user.password.startsWith('$2a') || user.password.startsWith('$2b')}`);
      
      // Test with the actual password
      if (user.email === 'admin@example.com') {
        const testPassword = 'admin123';
        const isMatch = await bcrypt.compare(testPassword, user.password);
        console.log(`🔑 Password "admin123" match: ${isMatch}`);
      }
      
      if (user.email === 'operator@example.com') {
        const testPassword = 'operator123';
        const isMatch = await bcrypt.compare(testPassword, user.password);
        console.log(`🔑 Password "operator123" match: ${isMatch}`);
      }
      
      if (user.email === 'driver1@example.com') {
        const testPassword = 'driver123';
        const isMatch = await bcrypt.compare(testPassword, user.password);
        console.log(`🔑 Password "driver123" match: ${isMatch}`);
      }
      
      console.log('----------------------------------------\n');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

checkUsers();