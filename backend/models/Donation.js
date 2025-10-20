import mongoose from 'mongoose';

const donationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['books', 'food', 'clothes', 'environment']
  },
  quantity: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  recipient: {
    type: String,
    required: true
  },
  location: {
    type: String,
    required: true
  },
  photos: [String],
  status: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending'
  },
  tokens: {
    type: Number,
    required: true
  },
  transactionHash: String
}, {
  timestamps: true
});

export default mongoose.model('Donation', donationSchema);