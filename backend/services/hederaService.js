import { 
  Client, 
  AccountCreateTransaction, 
  PrivateKey, 
  AccountBalanceQuery, 
  Hbar,
  TokenCreateTransaction,
  TokenAssociateTransaction,
  TransferTransaction
} from "@hashgraph/sdk";
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

class HederaService {
  constructor() {
    this.client = this.initClient();
    this.giveTokenId = process.env.GIVE_TOKEN_ID;
  }

  initClient() {
    const operatorId = process.env.HEDERA_OPERATOR_ID;
    const operatorKey = process.env.HEDERA_OPERATOR_KEY;
    const network = process.env.HEDERA_NETWORK || 'testnet';

    if (!operatorId || !operatorKey) {
      console.warn('⚠️  Hedera credentials not set - using simulated mode');
      return null;
    }

    let client;
    if (network === 'testnet') {
      client = Client.forTestnet();
    } else if (network === 'mainnet') {
      client = Client.forMainnet();
    } else {
      throw new Error('Invalid network specified');
    }

    client.setOperator(operatorId, PrivateKey.fromString(operatorKey));
    console.log('✅ Hedera client initialized for', network);
    return client;
  }

  // Create REAL Hedera account for user
  async createUserAccount(userId) {
    // If no Hedera client, return simulated account
    if (!this.client) {
      console.log('📱 Using simulated Hedera account');
      return {
        accountId: `0.0.${Math.floor(1000000 + Math.random() * 9000000)}`,
        privateKey: 'simulated-private-key',
        publicKey: 'simulated-public-key'
      };
    }

    try {
      const privateKey = await PrivateKey.generate();
      const publicKey = privateKey.publicKey;

      const transaction = new AccountCreateTransaction()
        .setKey(publicKey)
        .setInitialBalance(new Hbar(5)); // 5 HBAR initial balance

      const txResponse = await transaction.execute(this.client);
      const receipt = await txResponse.getReceipt(this.client);
      const accountId = receipt.accountId.toString();

      console.log(`✅ Created REAL Hedera account ${accountId} for user ${userId}`);

      return {
        accountId,
        privateKey: privateKey.toString(),
        publicKey: publicKey.toString()
      };
    } catch (error) {
      console.error('❌ Error creating Hedera account:', error);
      throw new Error('Failed to create Hedera account');
    }
  }

  // Get REAL account balance from Hedera network
  async getAccountBalance(accountId) {
    // If no Hedera client, return simulated balance
    if (!this.client) {
      console.log('📱 Using simulated balance for', accountId);
      return { hbars: "5.0", tokens: "0" };
    }

    try {
      const query = new AccountBalanceQuery().setAccountId(accountId);
      const balance = await query.execute(this.client);
      
      return {
        hbars: balance.hbars.toString(),
        tokens: balance.tokens.toString()
      };
    } catch (error) {
      console.error('❌ Error fetching balance:', error);
      return { hbars: "0", tokens: "0" };
    }
  }

  // Transfer GIVE tokens to user (real blockchain transaction)
  async transferTokens(toAccountId, amount) {
    // If no Hedera client or token not set, simulate transfer
    if (!this.client || !this.giveTokenId || this.giveTokenId === '0.0.0') {
      console.log(`📱 Simulating token transfer: ${amount} GIVE to ${toAccountId}`);
      return { success: true, transactionId: `simulated-${Date.now()}` };
    }

    try {
      const transaction = new TransferTransaction()
        .addTokenTransfer(this.giveTokenId, this.client.operatorAccountId, -amount)
        .addTokenTransfer(this.giveTokenId, toAccountId, amount);

      const txResponse = await transaction.execute(this.client);
      const receipt = await txResponse.getReceipt(this.client);
      
      console.log(`✅ Transferred ${amount} GIVE tokens to ${toAccountId}`);
      
      return {
        success: true,
        transactionId: txResponse.transactionId.toString(),
        status: receipt.status.toString()
      };
    } catch (error) {
      console.error('❌ Token transfer failed:', error);
      return { success: false, error: error.message };
    }
  }

  // Create GIVE token on Hedera (run once to set up)
  async createGiveToken() {
    if (!this.client) {
      console.log('❌ Cannot create token - Hedera client not initialized');
      return null;
    }

    try {
      const transaction = await new TokenCreateTransaction()
        .setTokenName("Give2Get Token")
        .setTokenSymbol("GIVE")
        .setTreasuryAccountId(this.client.operatorAccountId)
        .setInitialSupply(1000000) // 1 million tokens
        .setDecimals(0) // Whole tokens only
        .execute(this.client);

      const receipt = await transaction.getReceipt(this.client);
      const tokenId = receipt.tokenId.toString();
      
      console.log(`✅ Created GIVE token: ${tokenId}`);
      return tokenId;
    } catch (error) {
      console.error('❌ Token creation failed:', error);
      return null;
    }
  }

 
encryptPrivateKey(privateKey) {
  const algorithm = 'aes-256-gcm';
  const key = crypto.scryptSync(process.env.ENCRYPTION_KEY, 'salt', 32);
  const iv = crypto.randomBytes(16);
  
  const cipher = crypto.createCipher(algorithm, key);
  cipher.setAAD(Buffer.from('give2get'));
  
  let encrypted = cipher.update(privateKey, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  
  return {
    iv: iv.toString('hex'),
    data: encrypted,
    authTag: authTag.toString('hex')
  };
}

decryptPrivateKey(encryptedData) {
  const algorithm = 'aes-256-gcm';
  const key = crypto.scryptSync(process.env.ENCRYPTION_KEY, 'salt', 32);
  const iv = Buffer.from(encryptedData.iv, 'hex');
  
  const decipher = crypto.createDecipher(algorithm, key);
  decipher.setAAD(Buffer.from('give2get'));
  decipher.setAuthTag(Buffer.from(encryptedData.authTag, 'hex'));
  
  let decrypted = decipher.update(encryptedData.data, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}
}

export default new HederaService();
