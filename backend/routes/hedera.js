// backend/routes/hedera.js - FIX THIS
import express from 'express';
import auth from '../middleware/auth.js';
import User from '../models/User.js';
import hederaService from '../services/hederaService.js';

const router = express.Router();

// Get user's Hedera account info
router.get('/account', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);  // Changed from req.user.id to req.user._id
    
    if (!user.hederaAccount) {
      return res.status(404).json({ error: 'Hedera account not found' });
    }

    // Get balance from Hedera network
    const realBalance = await hederaService.getAccountBalance(user.hederaAccount.accountId);
    
    // Update user's balance in database
    user.hederaAccount.balance = realBalance.hbars;
    await user.save();

    res.json({
      accountId: user.hederaAccount.accountId,
      balance: realBalance.hbars,
      network: process.env.HEDERA_NETWORK || 'testnet'
    });
  } catch (error) {
    console.error('Get account error:', error);
    res.status(500).json({ error: 'Failed to fetch account data' });
  }
});

// Get user's tokens and balance
router.get('/tokens', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);  // Changed from req.user.id to req.user._id
    
    const balance = parseFloat(user.hederaAccount?.balance) || 0;
    
    res.json({
      totalTokens: balance,
      tokens: user.tokens || [],
      totalEarned: 2847,
      thisMonth: 425,
      redeemed: 1250,
      available: balance
    });
  } catch (error) {
    console.error('Get tokens error:', error);
    res.status(500).json({ error: 'Failed to fetch tokens' });
  }
});

export default router;