const express = require('express');
const router = express.Router();
const {
  createOrder,
  verifyPayment,
  getUserOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus
} = require('../controllers/orderController');
const { protect, adminOnly } = require('../middleware/auth');

router.route('/')
  .post(protect, createOrder);

router.route('/verify')
  .post(protect, verifyPayment);

router.route('/my-orders')
  .get(protect, getUserOrders);

router.route('/admin')
  .get(protect, adminOnly, getAllOrders);

router.route('/:id')
  .get(protect, getOrderById);

router.route('/:id/status')
  .put(protect, adminOnly, updateOrderStatus);

module.exports = router;
