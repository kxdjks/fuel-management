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
    console.log('🔐 Testing login...\n');
    
    const email = 'admin@example.com';
    const password = 'admin123';
    
    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      console.log('❌ User not found');
      process.exit(1);
    }
    
    console.log('✅ User found:');
    console.log('  Email:', user.email);
    console.log('  Name:', user.name);
    console.log('  Role:', user.role);
    console.log('  Password hash:', user.password);
    console.log('  Password hash length:', user.password.length);
    console.log('  Starts with $2a:', user.password.startsWith('$2a'));
    
    // Test direct compare
    console.log('\n🔑 Testing password comparison:');
    const directCompare = await bcrypt.compare(password, user.password);
    console.log(`  "${password}" matches: ${directCompare}`);
    
    // Test with wrong password
    const wrongCompare = await bcrypt.compare('wrongpassword', user.password);
    console.log(`  "wrongpassword" matches: ${wrongCompare}`);
    
    // If it fails, reset the password
    if (!directCompare) {
      console.log('\n❌ Password comparison failed. Resetting password...');
      const salt = await bcrypt.genSalt(10);
      const newHash = await bcrypt.hash(password, salt);
      user.password = newHash;
      await user.save();
      console.log('✅ Password reset!');
      
      // Test again
      const newCompare = await bcrypt.compare(password, user.password);
      console.log(`  New password match: ${newCompare}`);
      
      if (newCompare) {
        console.log('\n✅ Login should now work!');
      } else {
        console.log('\n❌ Still failing. Please check bcrypt installation.');
      }
    } else {
      console.log('\n✅ Password is correct! Login should work.');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

testLogin();