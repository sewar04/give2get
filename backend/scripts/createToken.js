import hederaService from '../services/hederaService.js';
import dotenv from 'dotenv';

dotenv.config();

async function createGiveToken() {
  try {
    console.log('🚀 Creating GIVE token on Hedera...');
    
    const tokenId = await hederaService.createGiveToken();
    
    if (tokenId) {
      console.log('✅ GIVE Token created successfully!');
      console.log('🔑 Token ID:', tokenId);
      console.log('\n📝 Add this to your .env file:');
      console.log(`GIVE_TOKEN_ID=${tokenId}`);
    } else {
      console.log('❌ Failed to create token');
    }
  } catch (error) {
    console.error('❌ Error creating token:', error);
  } finally {
    process.exit();
  }
}

createGiveToken();