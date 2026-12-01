const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Coupon = require('../models/Coupon');
const Setting = require('../models/Setting');
const { logActivity } = require('../utils/auditLogger');
const { createOrder: createRazorpayOrder, verifySignature } = require('../services/paymentService');
const { generateOnlineOrderNumber } = require('../services/billSequenceService');

// Create Order (Cash on Delivery or Razorpay Order Initiation)
const createOrder = async (req, res) => {
  const {
    shippingAddress,
    paymentMethod,
    couponCode,
    notes,
    isBuyNow,
    buyNowItem
  } = req.body;

  try {
    const storeSettings = await Setting.getSettings();
    if (!storeSettings.onlineSellingEnabled) {
      return res.status(403).json({
        success: false,
        message: 'Online ordering is currently unavailable. Please visit our physical store to purchase.'
      });
    }

    const orderItems = [];
    let subTotal = 0;
    let userCartDoc = null;

    if (isBuyNow && buyNowItem) {
      // 1. Handle Buy Now single item order creation securely
      const product = await Product.findById(buyNowItem.productId);
      if (!product || !product.isActive) {
        return res.status(400).json({ success: false, message: 'Product is no longer active.' });
      }

      let itemPrice = product.sellingPrice;
      let itemSku = product.sku;
      let itemCover = product.coverImage;
      let availableStock = product.stockQuantity;
      let colorName = product.color;
      let colorCode = null;

      if (product.variants && product.variants.length > 0 && buyNowItem.variantId) {
        const variant = product.variants.id(buyNowItem.variantId);
        if (!variant) {
          return res.status(404).json({ success: false, message: `Color variant not found for ${product.name}.` });
        }
        itemPrice = variant.price || product.sellingPrice;
        itemSku = variant.sku;
        itemCover = variant.coverImage || product.coverImage;
        availableStock = variant.stockQuantity;
        colorName = variant.colorName;
        colorCode = variant.colorCode;
      }

      const reqQty = Number(buyNowItem.quantity) || 1;
      if (availableStock < reqQty) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.name}${colorName ? ' (' + colorName + ')' : ''}. Only ${availableStock} remaining.`
        });
      }

      orderItems.push({
        product: product._id,
        variantId: buyNowItem.variantId || undefined,
        colorName,
        colorCode,
        variantSku: itemSku,
        name: product.name,
        sku: itemSku,
        quantity: reqQty,
        price: itemPrice,
        coverImage: itemCover
      });

      subTotal = itemPrice * reqQty;
    } else {
      // 1. Get user's cart for normal checkout
      userCartDoc = await Cart.findOne({ user: req.user._id }).populate('items.product');
      if (!userCartDoc || userCartDoc.items.length === 0) {
        return res.status(400).json({ success: false, message: 'Cart is empty' });
      }

      for (const item of userCartDoc.items) {
        const product = item.product;
        if (!product || !product.isActive) {
          return res.status(400).json({ success: false, message: `Product is no longer active.` });
        }

        let itemPrice = product.sellingPrice;
        let itemSku = product.sku;
        let itemCover = product.coverImage;
        let availableStock = product.stockQuantity;

        if (product.variants && product.variants.length > 0 && item.variantId) {
          const variant = product.variants.id(item.variantId);
          if (!variant) {
            return res.status(404).json({ success: false, message: `Color variant not found for ${product.name}.` });
          }
          itemPrice = variant.price || product.sellingPrice;
          itemSku = variant.sku;
          itemCover = variant.coverImage || product.coverImage;
          availableStock = variant.stockQuantity;
        }

        if (availableStock < item.quantity) {
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for ${product.name}${item.colorName ? ' (' + item.colorName + ')' : ''}. Only ${availableStock} remaining.`
          });
        }

        orderItems.push({
          product: product._id,
          variantId: item.variantId,
          colorName: item.colorName,
          colorCode: item.colorCode,
          variantSku: itemSku,
          name: product.name,
          sku: itemSku,
          quantity: item.quantity,
          price: itemPrice,
          coverImage: itemCover
        });

        subTotal += itemPrice * item.quantity;
      }
    }

    // 3. Apply Coupon Discount if applicable
    let discount = 0;
    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true });
      if (coupon && new Date() <= new Date(coupon.expiryDate) && coupon.usesCount < coupon.usageLimit) {
        if (subTotal >= coupon.minPurchase) {
          if (coupon.discountType === 'percentage') {
            discount = (subTotal * coupon.discountValue) / 100;
            if (coupon.maxDiscount && discount > coupon.maxDiscount) {
              discount = coupon.maxDiscount;
            }
          } else {
            discount = coupon.discountValue;
          }
        }
      }
    }

    const shippingCharges = subTotal >= 1500 ? 0 : 100; // Free shipping above ₹1500, else ₹100
    const totalAmount = subTotal - discount + shippingCharges;

    // Create unique sequential online order number (GS-ONL-YYYYMMDD-000001)
    const orderNumber = await generateOnlineOrderNumber();

    let razorpayOrder = null;

    // 4. Handle Razorpay or COD
    if (paymentMethod === 'Razorpay') {
      razorpayOrder = await createRazorpayOrder(totalAmount, orderNumber);
    }

    const order = new Order({
      user: req.user ? req.user._id : undefined,
      customerName: req.user?.name || req.body.customerName || undefined,
      customerEmail: req.user?.email || req.body.customerEmail || undefined,
      customerPhone: req.user?.phone || req.body.customerPhone || undefined,
      orderNumber,
      items: orderItems,
      shippingAddress,
      paymentMethod,
      paymentStatus: paymentMethod === 'COD' ? 'Pending' : 'Pending',
      razorpayOrderId: razorpayOrder ? razorpayOrder.id : undefined,
      couponCode,
      couponDiscount: discount,
      subTotal,
      shippingCharges,
      totalAmount,
      notes,
      source: 'online'
    });

    const savedOrder = await order.save();

    // 5. If Cash on Delivery, deduct stock immediately
    if (paymentMethod === 'COD') {
      for (const item of orderItems) {
        if (item.variantId) {
          await Product.updateOne(
            { _id: item.product, 'variants._id': item.variantId },
            { 
              $inc: { 
                'variants.$.stockQuantity': -item.quantity,
                stockQuantity: -item.quantity
              } 
            }
          );
        } else {
          await Product.findByIdAndUpdate(item.product, {
            $inc: { stockQuantity: -item.quantity }
          });
        }
      }

      // If coupon used, increment use count
      if (couponCode) {
        await Coupon.findOneAndUpdate({ code: couponCode.toUpperCase() }, { $inc: { usesCount: 1 } });
      }

      // Clear Cart only if normal checkout
      if (userCartDoc) {
        userCartDoc.items = [];
        await userCartDoc.save();
      }
    }

    res.status(201).json({
      success: true,
      order: savedOrder,
      razorpayOrder // send to client for checkout
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Verify Online Payment (Razorpay)
const verifyPayment = async (req, res) => {
  const {
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    orderId
  } = req.body;

  try {
    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({ success: false, message: 'Missing required payment verification details' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Authorization: User must own the order or be an admin
    const orderUserId = order.user ? (order.user._id ? order.user._id.toString() : order.user.toString()) : null;
    const isOwner = orderUserId && orderUserId === req.user._id.toString();
    const isAdmin = req.user && req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to verify payment for this order' });
    }

    // Replay protection: if already paid, return existing confirmed order safely
    if (order.paymentStatus === 'Paid') {
      return res.json({ success: true, message: 'Order is already marked as paid', order });
    }

    // Ensure Razorpay Order ID matches the order record
    if (order.razorpayOrderId && order.razorpayOrderId !== razorpayOrderId) {
      return res.status(400).json({ success: false, message: 'Order reference mismatch during payment verification' });
    }

    const isVerified = verifySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);
    if (!isVerified) {
      return res.status(400).json({ success: false, message: 'Payment verification failed: Invalid signature' });
    }

    order.paymentStatus = 'Paid';
    order.razorpayPaymentId = razorpayPaymentId;
    order.razorpaySignature = razorpaySignature;
    order.orderStatus = 'Confirmed';

    await order.save();

    // Deduct stock on successful payment
    for (const item of order.items) {
      if (item.variantId) {
        await Product.updateOne(
          { _id: item.product, 'variants._id': item.variantId },
          { 
            $inc: { 
              'variants.$.stockQuantity': -item.quantity,
              stockQuantity: -item.quantity
            } 
          }
        );
      } else {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stockQuantity: -item.quantity }
        });
      }
    }

    // Increment coupon uses
    if (order.couponCode) {
      await Coupon.findOneAndUpdate({ code: order.couponCode.toUpperCase() }, { $inc: { usesCount: 1 } });
    }

    // Clear cart for the user
    if (order.user) {
      await Cart.findOneAndUpdate({ user: order.user }, { $set: { items: [] } });
    }

    res.json({ success: true, message: 'Payment verified and order completed successfully', order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get User Orders
const getUserOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get Order Details by ID
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('user', 'name email phone');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Auth check: order owner or staff with permissions
    const orderUserId = order.user ? (order.user._id ? order.user._id.toString() : order.user.toString()) : null;
    const isOwner = orderUserId && orderUserId === req.user._id.toString();
    const isStaff = req.user && ['admin', 'pos_manager', 'cashier'].includes(req.user.role);

    if (!isOwner && !isStaff) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this order' });
    }

    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: Get all orders
const getAllOrders = async (req, res) => {
  try {
    const { status, search } = req.query;
    const query = {};

    if (status) {
      query.orderStatus = status;
    }

    if (search && typeof search === 'string') {
      const sanitizedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { orderNumber: { $regex: sanitizedSearch, $options: 'i' } },
        { 'shippingAddress.city': { $regex: sanitizedSearch, $options: 'i' } }
      ];
    }

    const orders = await Order.find(query)
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });

    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: Update shipping/order status
const updateOrderStatus = async (req, res) => {
  const { orderStatus, paymentStatus } = req.body;

  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Cancel order inventory restocking
    if (orderStatus === 'Cancelled' && order.orderStatus !== 'Cancelled') {
      for (const item of order.items) {
        if (item.variantId) {
          await Product.updateOne(
            { _id: item.product, 'variants._id': item.variantId },
            { $inc: { 'variants.$.stockQuantity': item.quantity } }
          );
        } else {
          await Product.findByIdAndUpdate(item.product, {
            $inc: { stockQuantity: item.quantity }
          });
        }
      }
    }

    const prevStatus = order.orderStatus;
    if (orderStatus) order.orderStatus = orderStatus;
    if (paymentStatus) order.paymentStatus = paymentStatus;

    await order.save();

    // Create Activity Audit Log for Order Status Update
    await logActivity({
      action: orderStatus === 'Cancelled' ? 'ORDER_CANCELLED' : 'ORDER_STATUS_CHANGED',
      module: 'ORDERS',
      entityType: 'Order',
      entityId: order._id,
      previousValue: { orderStatus: prevStatus },
      newValue: { orderStatus: order.orderStatus, paymentStatus: order.paymentStatus },
      actionType: 'Status Change',
      reason: `Order #${order.orderNumber} status changed from ${prevStatus} to ${order.orderStatus}`,
      user: req.user,
      metadata: {
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        totalAmount: order.totalAmount
      }
    });

    res.json({ success: true, message: 'Order updated successfully', order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createOrder,
  verifyPayment,
  getUserOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus
};
