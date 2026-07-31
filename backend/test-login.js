const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fuel_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const testLogin = async () => {
  try {
    const email = 'admin@example.com';
    const password = 'admin123';
    
    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      console.log('❌ User not found!');
      process.exit(1);
    }
    
    console.log('✅ User found!');
    console.log('Email:', user.email);
    console.log('Name:', user.name);
    console.log('Role:', user.role);
    console.log('Password hash:', user.password.substring(0, 30) + '...');
    
    // Test password comparison
    const isMatch = await bcrypt.compare(password, user.password);
    console.log('Password match:', isMatch);
    
    if (isMatch) {
      console.log('✅ Login successful!');
    } else {
      console.log('❌ Login failed - password mismatch');
      
      // Try to fix by re-hashing
      console.log('\nAttempting to fix password...');
      const salt = await bcrypt.genSalt(12);
      const newHash = await bcrypt.hash(password, salt);
      user.password = newHash;
      await user.save();
      console.log('✅ Password re-hashed!');
      
      // Test again
      const newMatch = await bcrypt.compare(password, user.password);
      console.log('New password match:', newMatch);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

testLogin();