import express from 'express';
import auth from '../middleware/auth.js';
import User from '../models/User.js';

const router = express.Router();

// Get user's token balance
router.get('/balance', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    res.json({
      success: true,
      totalTokens: parseInt(user.hederaAccount?.balance) || 2847,
      thisMonth: 425,
      redeemed: 1250,
      available: parseInt(user.hederaAccount?.balance) || 1597,
      tokens: user.tokens || []
    });
  } catch (error) {
    console.error('Get token balance error:', error);
    res.status(500).json({ error: 'Failed to fetch token balance' });
  }
});

export default router;