const Razorpay = require('razorpay');
const crypto = require('crypto');

let razorpayInstance = null;

const getRazorpayInstance = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret || keyId === 'rzp_test_placeholder_id') {
    console.warn('Razorpay keys not fully configured or placeholder is used. Transactions will default to Cash on Delivery or Mock Payment in UI.');
    return null;
  }

  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret
    });
  }
  return razorpayInstance;
};

const createOrder = async (amountInRupees, receiptId) => {
  const instance = getRazorpayInstance();
  if (!instance) {
    // Return mock order if keys are missing
    return {
      id: `mock_order_${Date.now()}_${Math.round(Math.random() * 1000)}`,
      amount: amountInRupees * 100,
      currency: 'INR',
      receipt: receiptId,
      status: 'created',
      isMock: true
    };
  }

  const options = {
    amount: Math.round(amountInRupees * 100), // amount in paisa
    currency: 'INR',
    receipt: receiptId
  };

  try {
    const order = await instance.orders.create(options);
    return order;
  } catch (error) {
    console.error('Error creating Razorpay order:', error);
    throw error;
  }
};

const verifySignature = (orderId, paymentId, signature) => {
  if (!orderId || !paymentId || !signature) {
    return false;
  }

  const isProd = process.env.NODE_ENV === 'production';
  const instance = getRazorpayInstance();

  // In production, mock orders are strictly forbidden
  if (orderId.startsWith('mock_order_')) {
    if (isProd) {
      console.error('[SECURITY ALERT] Mock order payment verification attempted in production for:', orderId);
      return false;
    }
    // Only permit mock orders in local development/test if Razorpay is not configured
    return !instance;
  }

  if (!instance) {
    return false;
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;

  const generatedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  try {
    const expected = Buffer.from(generatedSignature, 'hex');
    const provided = Buffer.from(signature, 'hex');

    if (expected.length !== provided.length) {
      return false;
    }

    return crypto.timingSafeEqual(expected, provided);
  } catch (err) {
    return false;
  }
};

module.exports = {
  createOrder,
  verifySignature
};
