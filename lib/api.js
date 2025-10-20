// lib/api.js
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'

export const api = {
  // Auth
  login: (email, password) => 
    fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    }),

  register: (userData) =>
    fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    }),

  // User
  getProfile: (token) =>
    fetch(`${API_BASE_URL}/user/profile`, {
      headers: { 'Authorization': `Bearer ${token}` }
    }),

  // Donations
  createDonation: (donationData, token) =>
    fetch(`${API_BASE_URL}/donations`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(donationData)
    }),

  getDonations: (token) =>
    fetch(`${API_BASE_URL}/donations`, {
      headers: { 'Authorization': `Bearer ${token}` }
    }),

  // Rewards
  getRewards: (token) =>
    fetch(`${API_BASE_URL}/rewards`, {
      headers: { 'Authorization': `Bearer ${token}` }
    }),

  redeemReward: (rewardId, token) =>
    fetch(`${API_BASE_URL}/rewards/${rewardId}/redeem`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    }),

  // Hedera
  getTokens: (token) =>
    fetch(`${API_BASE_URL}/hedera/tokens`, {
      headers: { 'Authorization': `Bearer ${token}` }
    }),

  getAccount: (token) =>
    fetch(`${API_BASE_URL}/hedera/account`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
}

// Helper to get token from localStorage
export const getToken = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('token')
  }
  return null
}

// Helper to handle API responses
export const handleResponse = async (response) => {
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error || 'API request failed')
  }
  return data
}