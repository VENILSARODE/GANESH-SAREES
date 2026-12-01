const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { handleAIChat } = require('../controllers/aiAssistantController');
const { protect, authorizeRoles } = require('../middleware/auth');

// Dedicated rate limiter for AI Assistant (30 requests per 15 minutes per IP)
const aiAssistantLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many AI Assistant requests. Please wait a few minutes before asking another question.'
  }
});

// Protect route: Only authorized Admin, Store Admin, or Cashier accounts
router.post(
  '/chat',
  aiAssistantLimiter,
  protect,
  authorizeRoles('admin', 'cashier', 'store_admin'),
  handleAIChat
);

module.exports = router;
