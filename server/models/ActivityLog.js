const mongoose = require('mongoose');

const ActivityLogSchema = new mongoose.Schema({
  activityId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  action: {
    type: String,
    required: true,
    index: true
  },
  module: {
    type: String,
    enum: [
      'PRODUCTS',
      'INVENTORY',
      'ORDERS',
      'POS',
      'CATEGORIES',
      'COLLECTIONS',
      'COUPONS',
      'BANNERS',
      'STAFF',
      'SETTINGS',
      'SYSTEM'
    ],
    required: true,
    index: true
  },
  entityType: {
    type: String,
    required: true
  },
  entityId: {
    type: mongoose.Schema.Types.Mixed
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    index: true
  },
  productName: {
    type: String
  },
  variantId: {
    type: mongoose.Schema.Types.ObjectId
  },
  variantColor: {
    type: String
  },
  sku: {
    type: String,
    index: true
  },
  previousValue: {
    type: mongoose.Schema.Types.Mixed
  },
  newValue: {
    type: mongoose.Schema.Types.Mixed
  },
  quantityChange: {
    type: Number
  },
  previousStock: {
    type: Number
  },
  newStock: {
    type: Number
  },
  actionType: {
    type: String,
    enum: [
      'Restock',
      'Adjustment',
      'Sale',
      'Manual update',
      'Status Change',
      'Price Change',
      'Creation',
      'Deletion',
      'General Update'
    ],
    default: 'General Update',
    index: true
  },
  reason: {
    type: String
  },
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  performedByName: {
    type: String,
    default: 'Admin'
  },
  userRole: {
    type: String,
    default: 'admin'
  },
  isStockChange: {
    type: Boolean,
    default: false,
    index: true
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Composite indexes for fast query filtering
ActivityLogSchema.index({ createdAt: -1 });
ActivityLogSchema.index({ module: 1, createdAt: -1 });
ActivityLogSchema.index({ actionType: 1, createdAt: -1 });
ActivityLogSchema.index({ productId: 1, createdAt: -1 });
ActivityLogSchema.index({ isStockChange: 1, createdAt: -1 });

module.exports = mongoose.model('ActivityLog', ActivityLogSchema);
