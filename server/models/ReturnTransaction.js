const mongoose = require('mongoose');

const ReturnedItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: false },
  name: { type: String },
  variantId: { type: mongoose.Schema.Types.ObjectId },
  colorName: { type: String },
  sku: { type: String },
  quantity: { type: Number, required: true },
  price: { type: Number, required: true },
  reason: { type: String, default: 'Customer Return' }
});

const ReplacementItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: false },
  name: { type: String },
  variantId: { type: mongoose.Schema.Types.ObjectId },
  colorName: { type: String },
  sku: { type: String },
  quantity: { type: Number, required: true },
  price: { type: Number, required: true }
});

const ReturnTransactionSchema = new mongoose.Schema({
  returnId: { type: String, unique: true, index: true },
  transactionType: { type: String, enum: ['RETURN', 'EXCHANGE'], default: 'RETURN' },
  originalBill: { type: String, required: true, index: true },
  items: [ReturnedItemSchema],
  replacementItem: ReplacementItemSchema,
  priceDifference: { type: Number, default: 0 },
  refundAmount: { type: Number, default: 0 },
  additionalPayment: { type: Number, default: 0 },
  paymentMethod: { type: String, enum: ['Cash', 'UPI', 'Card', 'Other', 'None'], default: 'Cash' },
  refundMethod: { type: String, enum: ['Cash', 'UPI', 'Card', 'Other', 'None'] },
  customerName: { type: String },
  customerPhone: { type: String },
  cashier: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  approvingManager: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['COMPLETED', 'PENDING', 'CANCELLED'], default: 'COMPLETED' },
  notes: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('ReturnTransaction', ReturnTransactionSchema);
