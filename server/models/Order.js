const mongoose = require('mongoose');

const OrderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: false },
  isManualSale: { type: Boolean, default: false },
  sareeType: { type: String },
  variantId: { type: mongoose.Schema.Types.ObjectId },
  colorName: { type: String },
  colorCode: { type: String },
  variantSku: { type: String },
  name: { type: String, required: true },
  sku: { type: String, default: 'MANUAL-SALE' }, // base or variant SKU
  quantity: { type: Number, required: true },
  price: { type: Number, required: true },
  coverImage: { type: mongoose.Schema.Types.Mixed, required: false, default: '/images/placeholders/saree-placeholder.jpg' },
  returnedQty: { type: Number, default: 0 }, // support counter returns

  // GST & Tax Snapshots per item (historical integrity)
  hsnCode: { type: String },
  gstRate: { type: Number, default: 0 },
  taxableAmount: { type: Number, default: 0 },
  cgst: { type: Number, default: 0 },
  sgst: { type: Number, default: 0 },
  igst: { type: Number, default: 0 },
  totalGst: { type: Number, default: 0 }
});

const ShippingAddressSchema = new mongoose.Schema({
  street: { type: String },
  city: { type: String },
  state: { type: String },
  pinCode: { type: String },
  country: { type: String, default: 'India' }
});

const GSTDetailsSchema = new mongoose.Schema({
  gstEnabled: { type: Boolean, default: false },
  gstin: { type: String },
  businessName: { type: String },
  businessState: { type: String },
  customerState: { type: String },
  taxType: { type: String, enum: ['INTRA_STATE', 'INTER_STATE', 'NONE'], default: 'INTRA_STATE' },
  taxMode: { type: String, default: 'inclusive' },
  defaultGstRate: { type: Number, default: 0 },
  taxableAmount: { type: Number, default: 0 },
  cgst: { type: Number, default: 0 },
  sgst: { type: Number, default: 0 },
  igst: { type: Number, default: 0 },
  totalGst: { type: Number, default: 0 },
  defaultHsn: { type: String }
}, { _id: false });

const OrderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false }, // optional for offline counter sales
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: false }, // reference to Customer
  orderNumber: { type: String, required: true, unique: true },
  items: [OrderItemSchema],
  shippingAddress: { type: ShippingAddressSchema, required: false },
  paymentMethod: { 
    type: String, 
    enum: ['COD', 'Razorpay', 'Cash', 'UPI', 'Card', 'Other'], 
    required: true 
  },
  paymentStatus: { type: String, enum: ['Pending', 'Paid', 'Failed', 'Refunded'], default: 'Pending' },
  razorpayOrderId: { type: String },
  razorpayPaymentId: { type: String },
  razorpaySignature: { type: String },
  orderStatus: {
    type: String,
    enum: [
      'Order Placed',
      'Confirmed',
      'Processing',
      'Packed',
      'Shipped',
      'Out for Delivery',
      'Delivered',
      'Cancelled',
      'Return Requested',
      'Returned',
      'Refunded',
      'Completed' // support immediate completion on POS
    ],
    default: 'Order Placed'
  },
  couponCode: { type: String },
  couponDiscount: { type: Number, default: 0 },
  subTotal: { type: Number, required: true },
  shippingCharges: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },
  notes: { type: String },
  
  // GST & Tax Master Snapshot for this bill
  gstDetails: { type: GSTDetailsSchema, required: false },

  // Sales Source & Customer Metadata
  source: { type: String, enum: ['online', 'offline'], default: 'online' },
  customerName: { type: String },
  customerPhone: { type: String },
  customerEmail: { type: String },
  cashier: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  returnedAmount: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Order', OrderSchema);
