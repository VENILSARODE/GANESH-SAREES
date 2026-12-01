const express = require('express');
const router = express.Router();
const {
  addStock,
  adjustStock,
  getInventoryHistory,
  getInventoryStats
} = require('../controllers/inventoryController');
const { protect, adminOnly } = require('../middleware/auth');

// Protected admin routes for stock management
router.use(protect);
router.use(adminOnly);

router.post('/add-stock', addStock);
router.post('/adjust', adjustStock);
router.get('/history', getInventoryHistory);
router.get('/stats', getInventoryStats);

module.exports = router;
