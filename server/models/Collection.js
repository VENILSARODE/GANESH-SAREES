const mongoose = require('mongoose');

const CollectionSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String },
  coverImage: { type: mongoose.Schema.Types.Mixed }, // String or { url, publicId }
  bannerImage: { type: mongoose.Schema.Types.Mixed }, // String or { url, publicId }
  isActive: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  displayOrder: { type: Number, default: 0 },
  startDate: { type: Date },
  endDate: { type: Date },
  products: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }]
}, { timestamps: true });

module.exports = mongoose.model('Collection', CollectionSchema);
