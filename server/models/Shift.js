const mongoose = require('mongoose');

const ShiftSchema = new mongoose.Schema({
  cashier: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  startTime: { type: Date, default: Date.now },
  endTime: { type: Date },
  status: { type: String, enum: ['open', 'closed'], default: 'open' },
  openingCash: { type: Number, required: true },
  cashSales: { type: Number, default: 0 },
  upiSales: { type: Number, default: 0 },
  cardSales: { type: Number, default: 0 },
  otherSales: { type: Number, default: 0 },
  cashRefunds: { type: Number, default: 0 },
  upiRefunds: { type: Number, default: 0 },
  cardRefunds: { type: Number, default: 0 },
  otherRefunds: { type: Number, default: 0 },
  returnsCount: { type: Number, default: 0 },
  discounts: { type: Number, default: 0 },
  expectedCash: { type: Number, default: 0 },
  actualCash: { type: Number },
  difference: { type: Number },
  notes: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Shift', ShiftSchema);
