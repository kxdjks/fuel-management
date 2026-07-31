const mongoose = require('mongoose');
const dotenv = require('dotenv');
const FuelInventory = require('./models/FuelInventory');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fuel_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const seedInventory = async () => {
  try {
    console.log('🔄 Seeding fuel inventory...');
    
    // Clear existing data
    await FuelInventory.deleteMany({});
    console.log('✅ Cleared existing inventory');
    
    // Create inventory data
    const inventory = await FuelInventory.insertMany([
      {
        fuelType: 'petrol',
        currentStock: 5000,
        minStockLevel: 500,
        maxStockLevel: 10000,
        unitPrice: 1.20,
        supplier: 'PetrolCo Ltd',
        lastDeliveryDate: new Date(),
        lastDeliveryQuantity: 2000
      },
      {
        fuelType: 'diesel',
        currentStock: 3000,
        minStockLevel: 400,
        maxStockLevel: 8000,
        unitPrice: 1.10,
        supplier: 'DieselCo Ltd',
        lastDeliveryDate: new Date(),
        lastDeliveryQuantity: 1500
      }
    ]);
    
    console.log(`✅ Created ${inventory.length} inventory items`);
    console.log('📋 Inventory:', inventory.map(item => ({
      fuelType: item.fuelType,
      currentStock: item.currentStock,
      unitPrice: item.unitPrice
    })));
    
    console.log('\n========================================');
    console.log('✅ DATABASE SEEDED SUCCESSFULLY!');
    console.log('========================================');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding inventory:', error);
    process.exit(1);
  }
};

seedInventory();