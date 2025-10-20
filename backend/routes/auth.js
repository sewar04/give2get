import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import hederaService from '../services/hederaService.js';
import { validateRegistration, validateLogin, handleValidationErrors } from '../middleware/validation.js';

const router = express.Router();

// Generate JWT Token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: '7d', // Reduced from 30d for better security
  });
};

// Register User with validation
router.post('/register', validateRegistration, handleValidationErrors, async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(409).json({ error: 'User already exists with this email' });
    }

    // Create user
    const user = await User.create({ name, email, password });

    // Create Hedera account (async - don't block registration)
    setTimeout(async () => {
      try {
        const hederaAccount = await hederaService.createUserAccount(user._id.toString());
        const encryptedKey = hederaService.encryptPrivateKey(hederaAccount.privateKey);
        
        user.hederaAccount = {
          accountId: hederaAccount.accountId,
          publicKey: hederaAccount.publicKey,
          encryptedPrivateKey: JSON.stringify(encryptedKey),
          balance: "5.0"
        };
        
        await user.save();
        console.log('✅ Hedera account created for user:', user._id);
      } catch (hederaError) {
        console.error('❌ Hedera account creation failed:', hederaError);
      }
    }, 0);

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      token: generateToken(user._id),
      message: 'User registered successfully. Hedera account creation in progress.'
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error during registration' });
  }
});

// Login User with validation
router.post('/login', validateLogin, handleValidationErrors, async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        hederaAccount: user.hederaAccount,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ error: 'Invalid email or password' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error during login' });
  }
});

export default router;