const mongoose = require('mongoose');

const BannerSchema = new mongoose.Schema({
  desktopImage: { type: mongoose.Schema.Types.Mixed, required: true }, // String or { url, publicId }
  mobileImage: { type: mongoose.Schema.Types.Mixed, required: true }, // String or { url, publicId }
  heading: { type: String },
  subtitle: { type: String },
  ctaText: { type: String },
  ctaLink: { type: String },
  isActive: { type: Boolean, default: true },
  displayOrder: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Banner', BannerSchema);
