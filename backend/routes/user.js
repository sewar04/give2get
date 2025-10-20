import express from 'express';
import User from '../models/User.js';
import Donation from '../models/Donation.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Get user profile with stats
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    const donations = await Donation.find({ user: req.user._id });
    
    const stats = {
      totalDonations: donations.length,
      totalTokens: parseFloat(user.hederaAccount?.balance) || 0,
      impact: {
        books: donations.filter(d => d.category === 'books').length,
        food: donations.filter(d => d.category === 'food').length,
        clothes: donations.filter(d => d.category === 'clothes').length,
        environment: donations.filter(d => d.category === 'environment').length
      }
    };

    res.json({
      success: true,
      data: {
        user,
        stats
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile'
    });
  }
});

export default router;