const express = require('express');
const router = express.Router();
const {
  getActivityLogs,
  getActivityStats,
  getActivityLogById
} = require('../controllers/activityLogController');
const { protect, adminOnly } = require('../middleware/auth');

// Protected admin routes for audit activity logs
router.use(protect);
router.use(adminOnly);

router.get('/', getActivityLogs);
router.get('/stats', getActivityStats);
router.get('/:id', getActivityLogById);

module.exports = router;
