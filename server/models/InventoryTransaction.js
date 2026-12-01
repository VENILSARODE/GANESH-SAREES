const mongoose = require('mongoose');

const InventoryTransactionSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  variantId: { type: mongoose.Schema.Types.ObjectId },
  colorName: { type: String },
  sku: { type: String, required: true },
  quantityChange: { type: Number, required: true }, // e.g., -1, +10, -5
  stockBefore: { type: Number, required: true },
  stockAfter: { type: Number, required: true },
  transactionType: {
    type: String,
    enum: [
      'ONLINE_SALE',
      'OFFLINE_SALE',
      'ONLINE_RETURN',
      'OFFLINE_RETURN',
      'OFFLINE_EXCHANGE',
      'OFFLINE_EXCHANGE_OUT',
      'ONLINE_EXCHANGE',
      'ONLINE_EXCHANGE_OUT',
      'STOCK_RECEIVED',
      'STOCK_ADJUSTMENT',
      'DAMAGED',
      'LOST',
      'CANCELLED_ORDER',
      'ORDER_RESTOCK'
    ],
    required: true
  },
  referenceId: { type: String }, // order number, bill number, or reason context
  source: { type: String, enum: ['online', 'offline', 'admin'], default: 'admin' },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // logged cashier or administrator
  notes: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('InventoryTransaction', InventoryTransactionSchema);
