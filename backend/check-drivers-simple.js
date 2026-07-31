const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fuel_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const checkDrivers = async () => {
  try {
    console.log('🔍 Checking all users in database...\n');
    
    // Get ALL users
    const allUsers = await User.find({});
    console.log(`📊 Total users: ${allUsers.length}`);
    
    console.log('\n📋 All users:');
    allUsers.forEach((user, index) => {
      console.log(`  ${index + 1}. ${user.name} (${user.email})`);
      console.log(`     Role: ${user.role}`);
      console.log(`     Driver ID: ${user.driverId || 'N/A'}`);
      console.log(`     RFID: ${user.rfidCard || 'N/A'}`);
      console.log(`     Active: ${user.isActive}`);
      console.log('---');
    });
    
    // Get drivers specifically
    const drivers = await User.find({ role: 'driver' });
    console.log(`\n🚗 Drivers found: ${drivers.length}`);
    
    if (drivers.length > 0) {
      drivers.forEach((driver, index) => {
        console.log(`  ${index + 1}. ${driver.name} (${driver.email})`);
      });
    } else {
      console.log('  ❌ No drivers found!');
      console.log('  💡 Make sure users have role="driver"');
    }
    
    console.log('\n========================================');
    console.log('📊 Summary:');
    console.log(`  Total Users: ${allUsers.length}`);
    console.log(`  Drivers: ${drivers.length}`);
    console.log('========================================');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

checkDrivers();