import express from 'express';
import Donation from '../models/Donation.js';
import User from '../models/User.js';
import auth from '../middleware/auth.js';
import hederaService from '../services/hederaService.js';

const router = express.Router();

// Calculate tokens based on donation category and quantity
const calculateTokens = (category, quantity) => {
  const tokenRates = {
    'books': 10,      // 10 tokens per book
    'food': 5,        // 5 tokens per meal
    'clothes': 3,     // 3 tokens per clothing item
    'environment': 15 // 15 tokens per environmental action
  };
  
  return tokenRates[category] * parseInt(quantity) || 0;
};

// Create new donation with token rewards
router.post('/', auth, async (req, res) => {
  try {
    const { category, quantity, description, recipient, location, photos } = req.body;
    
    // Calculate token reward
    const tokens = calculateTokens(category, quantity);
    
   // In the POST /donations route, replace the token awarding section:
const donation = new Donation({
  user: req.user._id,
  category,
  quantity,
  description,
  recipient,
  location,
  photos: photos || [],
  tokens,
  status: 'pending'
});

await donation.save();

// REAL Hedera token transfer
if (req.user.hederaAccount?.accountId) {
  const transferResult = await hederaService.transferTokens(
    req.user.hederaAccount.accountId,
    tokens
  );
  
  donation.transactionHash = transferResult.transactionId;
  await donation.save();
}

// Update user balance
const user = await User.findById(req.user._id);
const currentBalance = parseFloat(user.hederaAccount?.balance) || 0;
user.hederaAccount.balance = (currentBalance + tokens).toString();
await user.save();

    // Populate user data for response
    await donation.populate('user', 'name email');

    res.status(201).json({
      success: true,
      message: 'Donation recorded successfully! Tokens awarded.',
      data: {
        donation,
        tokensAwarded: tokens,
        newBalance: user.hederaAccount.balance
      }
    });

  } catch (error) {
    console.error('Create donation error:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Get user's donations
router.get('/', auth, async (req, res) => {
  try {
    const donations = await Donation.find({ user: req.user._id })
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
    
    const totalTokens = donations.reduce((sum, donation) => sum + donation.tokens, 0);
    
    res.json({
      success: true,
      data: donations,
      summary: {
        totalDonations: donations.length,
        totalTokensEarned: totalTokens
      }
    });
  } catch (error) {
    console.error('Get donations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch donations'
    });
  }
});

export default router;