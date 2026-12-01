const mongoose = require('mongoose');
const { getColorHex, formatColorName } = require('../utils/colorHelper');
const { normalizeProductVariants } = require('../utils/variantNormalizer');

const VariantSchema = new mongoose.Schema({
  color: { type: String }, // support variant.color
  colorName: { type: String }, // keep compatibility
  colorCode: { type: String, default: '#2E7D32' }, // Hex code
  sku: { type: String, required: true },
  stock: { type: Number }, // support variant.stock
  stockQuantity: { type: Number, required: true, default: 0 }, // keep compatibility
  price: { type: Number }, // Optional override
  originalPrice: { type: Number }, // Optional override
  discount: { type: Number, default: 0 },
  images: [{ type: mongoose.Schema.Types.Mixed }], // holds strings or {url, publicId}
  coverImage: { type: mongoose.Schema.Types.Mixed }, // holds string or {url, publicId}
  isActive: { type: Boolean, default: true },
  isDefault: { type: Boolean, default: false }
});

// Synchronize color/colorName, colorCode, stock/stockQuantity and calculate variant discount
VariantSchema.pre('validate', function (next) {
  // Sync color & colorName
  if (this.color && !this.colorName) {
    this.colorName = this.color;
  } else if (this.colorName && !this.color) {
    this.color = this.colorName;
  }

  // Auto-fill colorCode if missing
  if (!this.colorCode || this.colorCode === '#2E7D32') {
    this.colorCode = getColorHex(this.colorName || this.color || 'Standard');
  }

  // Sync stock & stockQuantity
  if (this.isModified('stockQuantity')) {
    this.stock = this.stockQuantity;
  } else if (this.isModified('stock')) {
    this.stockQuantity = this.stock;
  } else if (this.stockQuantity !== undefined) {
    this.stock = this.stockQuantity;
  } else if (this.stock !== undefined) {
    this.stockQuantity = this.stock;
  }

  if (this.originalPrice && this.price) {
    const disc = ((this.originalPrice - this.price) / this.originalPrice) * 100;
    this.discount = Math.round(disc > 0 ? disc : 0);
  }
  next();
});

const ProductSchema = new mongoose.Schema({
  productId: { type: String, required: true, unique: true },
  sku: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  shortDescription: { type: String, default: '' },
  fullDescription: { type: String, default: '' },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  collections: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Collection' }],
  sareeType: { type: String, default: 'Standard' }, // e.g. Banarasi, Kanjivaram
  fabric: { type: String, default: 'Standard' }, // e.g. Silk, Organza
  color: { type: String, default: 'Standard' }, // legacy/fallback field, auto-derived from primary variant
  occasion: { type: String }, // e.g. Wedding, Festive, Casual
  pattern: { type: String }, // e.g. Zari Woven, Printed
  workType: { type: String }, // e.g. Embroidery, Brocade
  sareeLength: { type: String, default: '5.5 meters' },
  blousePiece: { type: Boolean, default: true },
  blouseDetails: { type: String, default: '0.8 meters' }, // e.g. 0.8 meters
  washCare: { type: String, default: 'Gentle Hand Wash' },
  originalPrice: { type: Number },
  sellingPrice: { type: Number, required: true },
  discount: { type: Number, default: 0 }, // percentage
  stockQuantity: { type: Number, required: true, default: 0 },
  lowStockThreshold: { type: Number, default: 2 },
  images: [{ type: mongoose.Schema.Types.Mixed }], // holds strings or {url, publicId}
  coverImage: { type: mongoose.Schema.Types.Mixed, default: '/images/placeholders/saree-placeholder.jpg' }, // holds string or {url, publicId}
  ratings: { type: Number, default: 0 },
  reviewsCount: { type: Number, default: 0 },
  tags: [{ type: String }],
  newArrival: { type: Boolean, default: false },
  bestSeller: { type: Boolean, default: false },
  featured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  isQuickProduct: { type: Boolean, default: false }, // POS-only quick product flag
  showOnWebsite: { type: Boolean, default: true }, // Visibility on customer-facing website
  isPublic: { type: Boolean, default: true }, // Public storefront listing flag
  hsnCode: { type: String, trim: true }, // Optional HSN code
  gstRateOverride: { type: Number }, // Optional product-level GST override (e.g. 5, 12, 18)
  variants: [VariantSchema]
}, { timestamps: true });

// Auto-normalize sellable variants and aggregate total stock from variants
ProductSchema.pre('save', function (next) {
  if (!this.originalPrice && this.sellingPrice) {
    this.originalPrice = this.sellingPrice;
  }
  if (!this.coverImage) {
    this.coverImage = '/images/placeholders/saree-placeholder.jpg';
  }
  if (this.isQuickProduct) {
    this.showOnWebsite = false;
    this.isPublic = false;
  }

  try {
    const normalized = normalizeProductVariants(this);
    if (normalized && normalized.length > 0) {
      this.variants = normalized;
      if (this.variants[0] && (this.variants[0].colorName || this.variants[0].color)) {
        this.color = this.variants[0].colorName || this.variants[0].color;
      }
    }
  } catch (err) {
    // Graceful fallback to avoid interrupting save
  }

  if (this.variants && this.variants.length > 0) {
    const activeVariants = this.variants.filter(v => v.isActive !== false);
    if (activeVariants.length > 0) {
      const totalStock = activeVariants.reduce((sum, v) => sum + (v.stockQuantity !== undefined ? v.stockQuantity : (v.stock || 0)), 0);
      this.stockQuantity = totalStock;
    }
  }

  if (this.originalPrice && this.sellingPrice) {
    const disc = ((this.originalPrice - this.sellingPrice) / this.originalPrice) * 100;
    this.discount = Math.round(disc > 0 ? disc : 0);
  }
  next();
});

module.exports = mongoose.model('Product', ProductSchema);
