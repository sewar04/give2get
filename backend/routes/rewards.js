import express from 'express';
import Reward from '../models/Reward.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// GET all rewards
router.get('/', auth, async (req, res) => {
  try {
    const rewards = await Reward.find({ isActive: true })
      .select('-__v')
      .sort({ pointsRequired: 1 });
    
    res.json({
      success: true,
      data: rewards
    });
  } catch (error) {
    console.error('Get rewards error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch rewards'
    });
  }
});

// POST create new reward (admin functionality)
router.post('/', auth, async (req, res) => {
  try {
    const { name, description, pointsRequired, category, imageUrl } = req.body;

    const reward = new Reward({
      name,
      description,
      pointsRequired,
      category: category || 'voucher',
      imageUrl: imageUrl || '',
      createdBy: req.user._id
    });

    await reward.save();

    res.status(201).json({
      success: true,
      message: 'Reward created successfully',
      data: reward
    });
  } catch (error) {
    console.error('Create reward error:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// GET single reward
router.get('/:id', auth, async (req, res) => {
  try {
    const reward = await Reward.findOne({ 
      _id: req.params.id, 
      isActive: true 
    }).select('-__v');

    if (!reward) {
      return res.status(404).json({
        success: false,
        message: 'Reward not found'
      });
    }

    res.json({
      success: true,
      data: reward
    });
  } catch (error) {
    console.error('Get reward error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch reward'
    });
  }
});

// POST redeem reward
router.post('/:id/redeem', auth, async (req, res) => {
  try {
    const reward = await Reward.findOne({ 
      _id: req.params.id, 
      isActive: true 
    });

    if (!reward) {
      return res.status(404).json({
        success: false,
        message: 'Reward not found'
      });
    }

    const user = req.user;
    const userBalance = parseFloat(user.hederaAccount?.balance) || 0;

    if (userBalance < reward.pointsRequired) {
      return res.status(400).json({
        success: false,
        message: `Insufficient tokens. You need ${reward.pointsRequired} but have ${userBalance}`
      });
    }

    // Deduct tokens
    user.hederaAccount.balance = (userBalance - reward.pointsRequired).toString();
    await user.save();

    res.json({
      success: true,
      message: `Successfully redeemed ${reward.name}!`,
      data: {
        reward: reward.name,
        tokensSpent: reward.pointsRequired,
        newBalance: user.hederaAccount.balance,
        redemptionCode: `GIVE-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`
      }
    });

  } catch (error) {
    console.error('Redeem reward error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to redeem reward'
    });
  }
});

export default router;