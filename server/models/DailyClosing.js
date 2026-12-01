const mongoose = require('mongoose');

const DailyClosingSchema = new mongoose.Schema({
  date: { type: Date, required: true, default: Date.now },
  cashier: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  openingCash: { type: Number, required: true, default: 0 },
  cashSales: { type: Number, required: true, default: 0 },
  upiSales: { type: Number, required: true, default: 0 },
  cardSales: { type: Number, required: true, default: 0 },
  refunds: { type: Number, required: true, default: 0 },
  expectedCash: { type: Number, required: true, default: 0 },
  actualCash: { type: Number, required: true, default: 0 },
  difference: { type: Number, required: true, default: 0 },
  notes: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('DailyClosing', DailyClosingSchema);
