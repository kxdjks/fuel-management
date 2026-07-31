const fs = require('fs');
const path = require('path');

const pagesDir = './src/pages';

const files = [
  'Dashboard.js',
  'DispenseFuel.js',
  'RFIDDriverRegistration.js',
  'Drivers.js',
  'Vehicles.js',
  'FuelInventory.js',
  'Transactions.js'
];

files.forEach(file => {
  const filePath = path.join(pagesDir, file);
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Replace the useSocket destructuring with null-safe version
    content = content.replace(
      /const\s*{\s*socket\s*,\s*isConnected\s*}\s*=\s*useSocket\(\);/g,
      'const socketContext = useSocket();\n  const socket = socketContext?.socket || null;\n  const isConnected = socketContext?.isConnected || false;'
    );
    
    // Replace single useSocket without isConnected
    content = content.replace(
      /const\s*{\s*socket\s*}\s*=\s*useSocket\(\);/g,
      'const socketContext = useSocket();\n  const socket = socketContext?.socket || null;'
    );
    
    fs.writeFileSync(filePath, content);
    console.log(`✅ Updated ${file}`);
  }
});