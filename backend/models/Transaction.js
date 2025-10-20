// backend/models/Transaction.js
import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    required: true,
    enum: ['TOKEN_CREATE', 'HBAR_TRANSFER', 'TOKEN_TRANSFER', 'REWARD']
  },
  amount: String,
  tokenId: String,
  fromAccount: String,
  toAccount: String,
  transactionHash: String,
  status: {
    type: String,
    default: 'PENDING',
    enum: ['PENDING', 'SUCCESS', 'FAILED']
  },
  metadata: mongoose.Schema.Types.Mixed
}, {
  timestamps: true
});

export default mongoose.model('Transaction', transactionSchema);