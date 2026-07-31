const mongoose = require('mongoose');
const dotenv = require('dotenv');
const FuelInventory = require('./models/FuelInventory');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fuel_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const testAPI = async () => {
  try {
    console.log('🔍 Testing inventory API...');
    
    // Get all inventory
    const inventory = await FuelInventory.find({});
    console.log(`Found ${inventory.length} inventory items`);
    
    if (inventory.length === 0) {
      console.log('❌ No inventory found! Run seed-inventory.js first.');
    } else {
      console.log('✅ Inventory data:');
      inventory.forEach(item => {
        console.log(`  - ${item.fuelType}: ${item.currentStock} L @ $${item.unitPrice}/L`);
      });
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

testAPI();