const bcrypt = require('bcryptjs');

const testBcrypt = async () => {
  try {
    const password = 'admin123';
    
    console.log('🔬 Testing bcryptjs installation...');
    console.log('Password:', password);
    
    // Generate hash
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);
    
    console.log('Salt:', salt);
    console.log('Hash:', hash);
    console.log('Hash length:', hash.length);
    
    // Test compare
    const compareResult = await bcrypt.compare(password, hash);
    console.log('Compare result (should be true):', compareResult);
    
    // Test with wrong password
    const wrongResult = await bcrypt.compare('wrongpassword', hash);
    console.log('Wrong password result (should be false):', wrongResult);
    
    if (compareResult) {
      console.log('\n✅ Bcrypt is working correctly!');
    } else {
      console.log('\n❌ Bcrypt is NOT working correctly!');
      console.log('Please try reinstalling bcryptjs');
    }
  } catch (error) {
    console.error('Error:', error);
  }
};

testBcrypt();