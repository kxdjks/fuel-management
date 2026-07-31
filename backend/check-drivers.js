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
    console.log('🔍 Checking drivers in database...\n');
    
    // Get ALL users
    const allUsers = await User.find({});
    console.log(`📊 Total users: ${allUsers.length}`);
    
    // Get drivers
    const drivers = await User.find({ role: 'driver' });
    console.log(`🚗 Total drivers: ${drivers.length}`);
    
    if (drivers.length > 0) {
      console.log('\n📋 Driver list:');
      drivers.forEach((driver, index) => {
        console.log(`  ${index + 1}. ${driver.name} (${driver.email})`);
        console.log(`     Driver ID: ${driver.driverId || 'N/A'}`);
        console.log(`     RFID: ${driver.rfidCard || 'N/A'}`);
        console.log(`     Active: ${driver.isActive}`);
        console.log(`     Phone: ${driver.phone}`);
        console.log('---');
      });
    } else {
      console.log('\n❌ No drivers found in database.');
      console.log('💡 You need to register drivers first.');
    }
    
    console.log('\n========================================');
    console.log('📊 Summary:');
    console.log(`  Total Users: ${allUsers.length}`);
    console.log(`  Drivers: ${drivers.length}`);
    console.log(`  Active Drivers: ${drivers.filter(d => d.isActive).length}`);
    console.log('========================================');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

checkDrivers();