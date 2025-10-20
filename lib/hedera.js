// lib/hedera.js - PRODUCTION VERSION (NO MOCK DATA)
import {
  Client,
  AccountId,
  PrivateKey,
  AccountBalanceQuery,
  TokenCreateTransaction,
  TokenType,
  TokenSupplyType,
  Hbar,
  TokenInfoQuery,
  AccountCreateTransaction,
  TransferTransaction,
  TokenAssociateTransaction
} from "@hashgraph/sdk";

export class HederaService {
  constructor() {
    this.client = this.getClient();
  }

  getClient() {
    if (!process.env.HEDERA_OPERATOR_ID || !process.env.HEDERA_OPERATOR_KEY) {
      throw new Error('Hedera credentials not configured');
    }

    const operatorId = AccountId.fromString(process.env.HEDERA_OPERATOR_ID);
    const operatorKey = PrivateKey.fromString(process.env.HEDERA_OPERATOR_KEY);
    
    const client = process.env.HEDERA_NETWORK === 'mainnet' 
      ? Client.forMainnet() 
      : Client.forTestnet();
    
    client.setOperator(operatorId, operatorKey);
    return client;
  }

  async getAccountBalance(accountId) {
    const query = new AccountBalanceQuery()
      .setAccountId(AccountId.fromString(accountId));
    
    const balance = await query.execute(this.client);
    return balance.hbars.toString();
  }

  async getDetailedBalance(accountId) {
    if (!accountId) {
      throw new Error('Account ID is required');
    }

    const query = new AccountBalanceQuery()
      .setAccountId(AccountId.fromString(accountId));
    
    const balance = await query.execute(this.client);
    
    const tokenBalances = [];
    
    // Get token balances if any exist
    if (balance.tokens && balance.tokens._map) {
      for (const [tokenId, tokenBalance] of balance.tokens._map.entries()) {
        try {
          const tokenInfo = await new TokenInfoQuery()
            .setTokenId(tokenId)
            .execute(this.client);
          
          tokenBalances.push({
            tokenId: tokenId.toString(),
            balance: tokenBalance.toString(),
            name: tokenInfo.name,
            symbol: tokenInfo.symbol,
            decimals: tokenInfo.decimals
          });
        } catch (error) {
          // If we can't get token info, still include the balance
          tokenBalances.push({
            tokenId: tokenId.toString(),
            balance: tokenBalance.toString(),
            name: 'Unknown Token',
            symbol: '???',
            decimals: 0
          });
        }
      }
    }
    
    return {
      success: true,
      accountId: accountId,
      hbarBalance: balance.hbars.toString(),
      tokens: tokenBalances,
      timestamp: new Date().toISOString()
    };
  }

  // Create a new Hedera account for a user
  async createUserAccount(initialBalance = 10) { // 10 HBAR initial balance
    try {
      const privateKey = PrivateKey.generate();
      const publicKey = privateKey.publicKey;

      const transaction = new AccountCreateTransaction()
        .setKey(publicKey)
        .setInitialBalance(new Hbar(initialBalance));

      const txResponse = await transaction.execute(this.client);
      const receipt = await txResponse.getReceipt(this.client);
      const newAccountId = receipt.accountId.toString();

      return {
        accountId: newAccountId,
        privateKey: privateKey.toString(),
        publicKey: publicKey.toString()
      };
    } catch (error) {
      console.error('Error creating user account:', error);
      throw new Error(`Failed to create user account: ${error.message}`);
    }
  }

  // Transfer HBAR between accounts
  async transferHBAR(fromAccountId, toAccountId, amount, privateKey) {
    try {
      const transaction = new TransferTransaction()
        .addHbarTransfer(AccountId.fromString(fromAccountId), new Hbar(-amount))
        .addHbarTransfer(AccountId.fromString(toAccountId), new Hbar(amount))
        .freezeWith(this.client);

      // Sign with the sender's private key
      const signedTransaction = await transaction.sign(PrivateKey.fromString(privateKey));
      const txResponse = await signedTransaction.execute(this.client);
      const receipt = await txResponse.getReceipt(this.client);

      return {
        success: true,
        transactionId: txResponse.transactionId.toString(),
        status: receipt.status.toString()
      };
    } catch (error) {
      console.error('Error transferring HBAR:', error);
      throw new Error(`Transfer failed: ${error.message}`);
    }
  }

  // Transfer tokens (for G2G token rewards)
  async transferTokens(fromAccount, toAccount, amount, tokenId) {
    try {
      const transaction = new TransferTransaction()
        .addTokenTransfer(tokenId, fromAccount, -amount)
        .addTokenTransfer(tokenId, toAccount, amount)
        .freezeWith(this.client);

      const txResponse = await transaction.execute(this.client);
      const receipt = await txResponse.getReceipt(this.client);

      return {
        success: true,
        transactionId: txResponse.transactionId.toString(),
        status: receipt.status.toString()
      };
    } catch (error) {
      console.error('Error transferring tokens:', error);
      throw new Error(`Token transfer failed: ${error.message}`);
    }
  }

  // Associate token with account (required before receiving tokens)
  async associateToken(accountId, tokenId, privateKey) {
    try {
      const transaction = new TokenAssociateTransaction()
        .setAccountId(AccountId.fromString(accountId))
        .setTokenIds([tokenId])
        .freezeWith(this.client);

      const signedTransaction = await transaction.sign(PrivateKey.fromString(privateKey));
      const txResponse = await signedTransaction.execute(this.client);
      const receipt = await txResponse.getReceipt(this.client);

      return {
        success: true,
        transactionId: txResponse.transactionId.toString(),
        status: receipt.status.toString()
      };
    } catch (error) {
      console.error('Error associating token:', error);
      throw new Error(`Token association failed: ${error.message}`);
    }
  }

  async createNFTforUser(accountId, metadata) {
    const transaction = new TokenCreateTransaction()
      .setTokenName(metadata.name || "Impact Token")
      .setTokenSymbol(metadata.symbol || "IMPACT")
      .setTokenType(TokenType.NonFungibleUnique)
      .setDecimals(0)
      .setInitialSupply(0)
      .setTreasuryAccountId(AccountId.fromString(accountId))
      .setSupplyType(TokenSupplyType.Finite)
      .setMaxSupply(metadata.maxSupply || 1000)
      .setTokenMemo(JSON.stringify(metadata))
      .freezeWith(this.client);

    const txResponse = await transaction.execute(this.client);
    const receipt = await txResponse.getReceipt(this.client);
    
    return receipt.tokenId.toString();
  }
}

export const hederaService = new HederaService();