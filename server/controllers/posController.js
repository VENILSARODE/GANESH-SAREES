const Order = require('../models/Order');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const User = require('../models/User');
const DailyClosing = require('../models/DailyClosing');
const InventoryTransaction = require('../models/InventoryTransaction');
const Counter = require('../models/Counter');
const Shift = require('../models/Shift');
const ReturnTransaction = require('../models/ReturnTransaction');
const TaxConfig = require('../models/TaxConfig');
const { calculateOrderTax, round2 } = require('../utils/taxService');
const { logActivity } = require('../utils/auditLogger');
const { generatePOSBillNumber, generateExchangeNumber, generateReturnNumber } = require('../services/billSequenceService');
const mongoose = require('mongoose');

// Helper to sanitize/slugify colors & SKUs
const sanitizeSlug = (val) => {
  if (!val) return '';
  return val.toString().toLowerCase().trim().replace(/[\s_]+/g, '-').replace(/[^\w-]/g, '');
};

// 1. POS Product/Variant Barcode & SKU Lookup
const lookupProduct = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) {
      return res.status(400).json({ success: false, message: 'Search query is required' });
    }

    const queryStr = q.trim();
    const sanitizedQuery = queryStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // 1. Exact Match on Variant SKU or Barcode
    let product = await Product.findOne({
      isActive: true,
      'variants.sku': { $regex: new RegExp(`^${sanitizedQuery}$`, 'i') }
    }).populate('category', 'name');

    if (product) {
      const variant = product.variants.find(
        v => v.sku.toLowerCase() === queryStr.toLowerCase()
      );
      return res.json({
        success: true,
        type: 'exact_variant',
        product,
        variant
      });
    }

    // 2. Exact Match on Base Product SKU
    product = await Product.findOne({
      isActive: true,
      sku: { $regex: new RegExp(`^${sanitizedQuery}$`, 'i') }
    }).populate('category', 'name');

    if (product) {
      // If product has variants, return them so cashier can choose color
      if (product.variants && product.variants.length > 0) {
        return res.json({
          success: true,
          type: 'base_product_with_variants',
          product,
          variants: product.variants
        });
      }
      return res.json({
        success: true,
        type: 'exact_base',
        product
      });
    }

    // 3. Broad search by Saree name, fabric, category, color, or partial text
    const words = queryStr.split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).filter(Boolean);

    let searchCondition;
    if (words.length > 1) {
      searchCondition = {
        isActive: true,
        $and: words.map(w => ({
          $or: [
            { name: { $regex: w, $options: 'i' } },
            { sareeType: { $regex: w, $options: 'i' } },
            { fabric: { $regex: w, $options: 'i' } },
            { color: { $regex: w, $options: 'i' } },
            { 'variants.colorName': { $regex: w, $options: 'i' } },
            { 'variants.sku': { $regex: w, $options: 'i' } },
            { sku: { $regex: w, $options: 'i' } }
          ]
        }))
      };
    } else {
      searchCondition = {
        isActive: true,
        $or: [
          { name: { $regex: sanitizedQuery, $options: 'i' } },
          { sku: { $regex: sanitizedQuery, $options: 'i' } },
          { sareeType: { $regex: sanitizedQuery, $options: 'i' } },
          { fabric: { $regex: sanitizedQuery, $options: 'i' } },
          { color: { $regex: sanitizedQuery, $options: 'i' } },
          { 'variants.colorName': { $regex: sanitizedQuery, $options: 'i' } },
          { 'variants.sku': { $regex: sanitizedQuery, $options: 'i' } }
        ]
      };
    }

    const searchResults = await Product.find(searchCondition)
      .populate('category', 'name')
      .limit(20);

    return res.json({
      success: true,
      type: 'search_results',
      results: searchResults
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 2. POS Search/Lookup Customers by Phone (Prefix + Exact + Normalized lookup)
const lookupCustomer = async (req, res) => {
  try {
    const { phone, query } = req.query;
    const rawSearch = (phone || query || '').trim();
    if (!rawSearch) {
      return res.status(400).json({ success: false, message: 'Phone number parameter required' });
    }

    // Helper to escape regex special characters
    const escapeRegex = (text) => text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');

    // Clean and normalize phone number
    const cleanPhone = rawSearch.replace(/[\s\-\(\)\+]/g, '');
    const clean10Digit = cleanPhone.length > 10 && cleanPhone.startsWith('91') ? cleanPhone.slice(2) : cleanPhone;

    const escapedRaw = escapeRegex(rawSearch);
    const escapedClean = escapeRegex(cleanPhone);
    const escaped10 = escapeRegex(clean10Digit);

    const conditions = [];
    if (escaped10) conditions.push({ phone: { $regex: escaped10, $options: 'i' } });
    if (escapedClean && escapedClean !== escaped10) conditions.push({ phone: { $regex: escapedClean, $options: 'i' } });
    if (escapedRaw) {
      conditions.push({ phone: { $regex: escapedRaw, $options: 'i' } });
      conditions.push({ name: { $regex: escapedRaw, $options: 'i' } });
    }

    const searchQuery = conditions.length > 0 ? { $or: conditions } : {};

    // Find matching records in Customer collection
    const customers = await Customer.find(searchQuery)
      .sort({ totalSpent: -1, ordersCount: -1 })
      .limit(10);

    // Also find matching customer accounts in User collection (role 'customer')
    const users = await User.find({
      role: 'customer',
      ...searchQuery
    }).limit(10);

    // Deduplicate into normalized list
    const customerMap = new Map();
    customers.forEach(c => {
      customerMap.set(c.phone, {
        _id: c._id,
        customerId: c._id,
        name: c.name,
        phone: c.phone,
        email: c.email || '',
        ordersCount: c.ordersCount || 0,
        totalSpent: c.totalSpent || 0,
        source: 'customer'
      });
    });

    users.forEach(u => {
      if (u.phone && !customerMap.has(u.phone)) {
        customerMap.set(u.phone, {
          _id: u._id,
          userId: u._id,
          name: u.name,
          phone: u.phone,
          email: u.email || '',
          ordersCount: 0,
          totalSpent: 0,
          source: 'user'
        });
      }
    });

    const results = Array.from(customerMap.values());
    
    // Find exact phone match if exists
    const exactMatch = results.find(c => {
      const cClean = c.phone.replace(/[\s\-\(\)\+]/g, '');
      return cClean === clean10Digit || cClean === cleanPhone || c.phone === rawSearch;
    });

    return res.json({
      success: true,
      found: results.length > 0,
      exactMatch: exactMatch || null,
      customer: exactMatch || (results.length === 1 ? results[0] : null),
      customers: results
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 3. Generate Offline POS Bill with manual atomic rollback protection (replica set independent)
const generatePOSBill = async (req, res) => {
  const {
    items, // array of { product, variantId, quantity, price, name, sku, colorName, coverImage }
    customerName,
    customerPhone,
    customerEmail,
    customerId,
    paymentMethod,
    discount = 0,
    notes
  } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ success: false, message: 'POS cart is empty' });
  }

  // Active shift lookup (optional - shift closing system disabled)
  const activeShift = await Shift.findOne({ cashier: req.user._id, status: 'open' });

  const stockUpdatesTracker = []; // Keep track of completed updates for manual rollback

  try {
    let subTotal = 0;
    const orderItems = [];

    // Process each cart item sequentially
    for (const item of items) {
      // 1. Handle Unregistered / Quick Bill item sale without inventory tracking
      if (item.isManualSale || !item.product) {
        const cleanName = item.name ? item.name.replace(/\s*\(Manual Sale\)/gi, '').trim() : '';
        const cleanType = (item.sareeType || '').replace(/\s*\(Manual Sale\)/gi, '').trim();
        const itemName = cleanName || cleanType || 'Item';
        const rawType = cleanType || itemName;
        const itemQty = Math.max(1, Number(item.quantity) || 1);
        const itemPrice = Math.max(0, Number(item.price) || 0);

        orderItems.push({
          product: null,
          isManualSale: true,
          sareeType: rawType,
          colorName: item.colorName ? item.colorName.trim() : 'Standard',
          variantSku: 'GS-SAREE',
          name: itemName,
          sku: 'GS-SAREE',
          quantity: itemQty,
          price: itemPrice,
          coverImage: item.coverImage || '/images/placeholders/saree-placeholder.jpg',
          hsnCode: '5007',
          gstRateOverride: undefined
        });

        subTotal += itemPrice * itemQty;
        continue;
      }

      const prodDoc = await Product.findById(item.product);
      if (!prodDoc || !prodDoc.isActive) {
        throw new Error(`Product ${item.name || item.sku} is no longer active.`);
      }

      let availableStock = prodDoc.stockQuantity;
      let targetSku = prodDoc.sku;
      let targetCover = prodDoc.coverImage;

      let targetVariant = null;
      if (item.variantId && item.variantId !== 'base' && !String(item.variantId).startsWith('base_')) {
        targetVariant = prodDoc.variants.id(item.variantId);
      }
      if (!targetVariant && item.sku && prodDoc.variants && prodDoc.variants.length > 0) {
        targetVariant = prodDoc.variants.find(v => v.sku && v.sku.toLowerCase() === item.sku.toLowerCase());
      }
      if (!targetVariant && item.colorName && prodDoc.variants && prodDoc.variants.length > 0) {
        targetVariant = prodDoc.variants.find(v => v.colorName && v.colorName.toLowerCase() === item.colorName.toLowerCase());
      }

      if (targetVariant) {
        item.variantId = targetVariant._id;
        availableStock = targetVariant.stockQuantity;
        targetSku = targetVariant.sku;
        targetCover = targetVariant.coverImage || prodDoc.coverImage;
      } else if (item.variantId && prodDoc.variants && prodDoc.variants.length > 0) {
        // If variant was explicitly required but not found
        throw new Error(`Variant not found for color ${item.colorName || ''} on ${prodDoc.name}`);
      }

      if (availableStock < item.quantity) {
        throw new Error(`Only ${availableStock} units of ${prodDoc.name} (${item.colorName || 'Default'}) are available.`);
      }

      // Perform atomic decrement
      let updateResult;
      if (item.variantId) {
        updateResult = await Product.updateOne(
          {
            _id: item.product,
            variants: {
              $elemMatch: {
                _id: item.variantId,
                stockQuantity: { $gte: item.quantity }
              }
            }
          },
          {
            $inc: {
              'variants.$.stockQuantity': -item.quantity,
              'variants.$.stock': -item.quantity,
              stockQuantity: -item.quantity
            }
          }
        );
      } else {
        updateResult = await Product.updateOne(
          {
            _id: item.product,
            stockQuantity: { $gte: item.quantity }
          },
          {
            $inc: { stockQuantity: -item.quantity }
          }
        );
      }

      if (updateResult.modifiedCount === 0) {
        throw new Error(`Concurrency Lock: Stock for ${prodDoc.name} changed before order save. Try again.`);
      }

      // Track the stock movement for rollback
      stockUpdatesTracker.push({
        product: prodDoc._id,
        variantId: item.variantId,
        quantity: item.quantity
      });

      const prodHsn = prodDoc.hsnCode || undefined;
      const prodGstOverride = (prodDoc.gstRateOverride !== undefined && prodDoc.gstRateOverride !== null && prodDoc.gstRateOverride >= 0)
        ? prodDoc.gstRateOverride
        : undefined;

      orderItems.push({
        product: prodDoc._id,
        variantId: item.variantId,
        colorName: item.colorName,
        variantSku: targetSku,
        name: prodDoc.name,
        sku: targetSku,
        quantity: item.quantity,
        price: item.price,
        coverImage: typeof targetCover === 'string' ? targetCover : (targetCover?.url || '/images/placeholders/saree-placeholder.jpg'),
        hsnCode: prodHsn,
        gstRateOverride: prodGstOverride
      });

      subTotal += item.price * item.quantity;
    }

    const totalAmount = Math.max(0, subTotal - discount);

    // Calculate Centralized GST Breakdown (GST is strictly inclusive in product prices)
    const taxConfig = await TaxConfig.getConfig();
    const customerState = (req.body.customerState || req.body.state || taxConfig.businessState || '').trim();
    const taxResult = calculateOrderTax(taxConfig, orderItems, discount, customerState);

    // Build final order items containing item-level GST snapshots
    const finalOrderItems = orderItems.map((oi, idx) => {
      const itTax = (taxResult.itemsTax && taxResult.itemsTax[idx]) || {};
      return {
        product: oi.product || undefined,
        isManualSale: !!oi.isManualSale,
        sareeType: oi.sareeType || undefined,
        variantId: oi.variantId,
        colorName: oi.colorName,
        variantSku: oi.variantSku,
        name: oi.name,
        sku: oi.sku || 'MANUAL-SALE',
        quantity: oi.quantity,
        price: oi.price,
        coverImage: oi.coverImage || '/images/placeholders/saree-placeholder.jpg',
        hsnCode: oi.hsnCode || taxConfig.defaultHsn || '5007',
        gstRate: itTax.gstRate ?? (taxConfig.gstEnabled ? taxConfig.defaultGstRate : 0),
        taxableAmount: itTax.taxableAmount ?? (oi.price * oi.quantity),
        cgst: itTax.cgst ?? 0,
        sgst: itTax.sgst ?? 0,
        igst: itTax.igst ?? 0,
        totalGst: itTax.totalGst ?? 0
      };
    });

    // Create unique sequential Bill Number using centralized atomic service (YYMMDD-XXXXX, e.g. 261029-00001)
    const billNumber = await generatePOSBillNumber();

    // Handle offline customer loyalty save & linkage
    let linkedCustomerId = customerId || null;
    let linkedUserId = null;

    if (customerPhone && customerPhone.trim()) {
      const cleanPhone = customerPhone.trim().replace(/[\s\-\(\)\+]/g, '');
      const clean10Digit = cleanPhone.length > 10 && cleanPhone.startsWith('91') ? cleanPhone.slice(2) : cleanPhone;
      
      let customer = null;
      if (customerId) {
        customer = await Customer.findById(customerId);
      }
      if (!customer) {
        customer = await Customer.findOne({
          $or: [{ phone: clean10Digit }, { phone: cleanPhone }, { phone: customerPhone.trim() }]
        });
      }

      if (!customer) {
        customer = new Customer({
          name: (customerName || 'Walk-in Customer').trim(),
          phone: clean10Digit || cleanPhone,
          email: customerEmail ? customerEmail.trim() : undefined
        });
      } else {
        // Update name or email if previously generic or updated
        if (customerName && customerName.trim() && customer.name === 'Walk-in Customer') {
          customer.name = customerName.trim();
        }
        if (customerEmail && customerEmail.trim() && !customer.email) {
          customer.email = customerEmail.trim();
        }
      }
      customer.ordersCount = (customer.ordersCount || 0) + 1;
      customer.totalSpent = (customer.totalSpent || 0) + totalAmount;
      await customer.save();
      linkedCustomerId = customer._id;

      // Check if phone matches an existing online User
      const matchingUser = await User.findOne({
        role: 'customer',
        $or: [{ phone: clean10Digit }, { phone: cleanPhone }, { phone: customerPhone.trim() }]
      });
      if (matchingUser) {
        linkedUserId = matchingUser._id;
      }
    }

    const order = new Order({
      orderNumber: billNumber,
      items: finalOrderItems,
      paymentMethod,
      paymentStatus: 'Paid', // immediate counter sale is paid
      orderStatus: 'Completed', // immediate counter sale is completed
      couponDiscount: discount,
      subTotal,
      shippingCharges: 0,
      totalAmount,
      notes,
      source: 'offline',
      customer: linkedCustomerId,
      user: linkedUserId,
      customerName: customerName || 'Walk-in Customer',
      customerPhone,
      customerEmail,
      cashier: req.user._id,
      gstDetails: {
        gstEnabled: taxResult.gstEnabled,
        gstin: taxResult.gstin,
        businessName: taxResult.businessName,
        businessState: taxResult.businessState,
        customerState: taxResult.customerState,
        taxType: taxResult.taxType,
        taxMode: 'inclusive',
        defaultGstRate: taxResult.defaultGstRate,
        taxableAmount: taxResult.taxableAmount,
        cgst: taxResult.cgst,
        sgst: taxResult.sgst,
        igst: taxResult.igst,
        totalGst: taxResult.totalGst,
        defaultHsn: taxResult.defaultHsn
      }
    });

    const savedOrder = await order.save();

    // Accumulate sales statistics directly onto active shift register if present
    if (activeShift) {
      if (paymentMethod === 'Cash') activeShift.cashSales += totalAmount;
      else if (paymentMethod === 'UPI') activeShift.upiSales += totalAmount;
      else if (paymentMethod === 'Card') activeShift.cardSales += totalAmount;
      else activeShift.otherSales += totalAmount;
      activeShift.discounts += discount;
      await activeShift.save();
    }

    // Save inventory transaction history logs
    for (const tracker of stockUpdatesTracker) {
      const itemDetail = orderItems.find(
        i => i.product.toString() === tracker.product.toString() && 
        (!tracker.variantId || i.variantId?.toString() === tracker.variantId?.toString())
      );
      
      const prod = await Product.findById(tracker.product);
      let afterVal = prod ? prod.stockQuantity : 0;
      if (tracker.variantId && prod) {
        const v = prod.variants.id(tracker.variantId);
        afterVal = v ? v.stockQuantity : 0;
      }

      await InventoryTransaction.create({
        product: tracker.product,
        variantId: tracker.variantId,
        colorName: itemDetail?.colorName,
        sku: itemDetail?.sku || 'N/A',
        quantityChange: -tracker.quantity,
        stockBefore: afterVal + tracker.quantity,
        stockAfter: afterVal,
        transactionType: 'OFFLINE_SALE',
        referenceId: billNumber,
        source: 'offline',
        user: req.user._id
      });

      // Create Activity Audit Log for POS Sale
      await logActivity({
        action: 'POS_SALE_COMPLETED',
        module: 'POS',
        entityType: 'Order',
        entityId: savedOrder._id,
        productId: tracker.product,
        productName: prod ? prod.name : itemDetail?.name,
        variantId: tracker.variantId,
        variantColor: itemDetail?.colorName,
        sku: itemDetail?.sku || itemDetail?.variantSku,
        quantityChange: -tracker.quantity,
        previousStock: afterVal + tracker.quantity,
        newStock: afterVal,
        actionType: 'Sale',
        reason: `POS Sale completed (Bill #${billNumber}). Sold ${tracker.quantity} units.`,
        user: req.user,
        lowStockThreshold: prod?.lowStockThreshold || 2,
        metadata: {
          billNumber,
          customerName: customerName || 'Walk-in Customer',
          paymentMethod,
          itemPrice: itemDetail?.price,
          totalAmount
        }
      });
    }

    res.status(201).json({
      success: true,
      message: 'POS Counter Bill generated successfully!',
      order: savedOrder
    });
  } catch (error) {
    // Perform manual rollback of all successfully updated items
    for (const rollbackItem of stockUpdatesTracker) {
      try {
        if (rollbackItem.variantId) {
          await Product.updateOne(
            { _id: rollbackItem.product, 'variants._id': rollbackItem.variantId },
            {
              $inc: {
                'variants.$.stockQuantity': rollbackItem.quantity,
                stockQuantity: rollbackItem.quantity
              }
            }
          );
        } else {
          await Product.updateOne(
            { _id: rollbackItem.product },
            { $inc: { stockQuantity: rollbackItem.quantity } }
          );
        }
      } catch (rollbackErr) {
        console.error('Critical stock rollback error:', rollbackErr);
      }
    }
    
    res.status(400).json({ success: false, message: error.message });
  }
};

// 4. POS Counter Returns & Exchanges handling
const processPOSReturn = async (req, res) => {
  const {
    billNumber,
    itemId,
    returnQty,
    transactionType = 'RETURN', // 'RETURN' | 'EXCHANGE'
    replacementProduct, // { product, variantId, colorName, sku, quantity, price, name }
    refundMethod = 'Cash',
    paymentMethod = 'Cash',
    reason = 'Customer Return',
    notes = '',
    approvingManagerId
  } = req.body;

  if (!billNumber || !itemId || !returnQty || Number(returnQty) <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid return parameters' });
  }

  const numReturnQty = Number(returnQty);

  // Active shift lookup (optional)
  const activeShift = await Shift.findOne({ cashier: req.user._id, status: 'open' });

  try {
    const order = await Order.findOne({ orderNumber: billNumber });
    if (!order) {
      throw new Error(`Bill ${billNumber} not found.`);
    }

    const item = order.items.id(itemId);
    if (!item) {
      throw new Error('Item not found in this bill.');
    }

    const alreadyReturned = item.returnedQty || 0;
    const maxReturnable = item.quantity - alreadyReturned;

    if (numReturnQty > maxReturnable) {
      throw new Error(`Cannot return ${numReturnQty} items. Max returnable is ${maxReturnable}.`);
    }

    // 1. Lookup returned product to check and restore inventory (if catalog product)
    let returnedProdDoc = null;
    if (item.product) {
      returnedProdDoc = await Product.findById(item.product);
      if (returnedProdDoc) {
        let returnedItemCurrentStock = returnedProdDoc.stockQuantity;
        if (item.variantId) {
          const v = returnedProdDoc.variants.id(item.variantId);
          returnedItemCurrentStock = v ? v.stockQuantity : 0;
        }

        // Atomic increment stock for returned item
        if (item.variantId) {
          await Product.updateOne(
            { _id: item.product, 'variants._id': item.variantId },
            {
              $inc: {
                'variants.$.stockQuantity': numReturnQty,
                stockQuantity: numReturnQty
              }
            }
          );
        } else {
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stockQuantity: numReturnQty } }
          );
        }

        // Inventory Transaction History log for Returned item
        await InventoryTransaction.create({
          product: item.product,
          variantId: item.variantId,
          colorName: item.colorName,
          sku: item.sku,
          quantityChange: numReturnQty,
          stockBefore: returnedItemCurrentStock,
          stockAfter: returnedItemCurrentStock + numReturnQty,
          transactionType: 'OFFLINE_RETURN',
          referenceId: billNumber,
          source: order.source || 'offline',
          user: req.user._id
        });
      }
    }

    let replacementItemData = null;
    let priceDifference = 0;
    let actualRefundAmount = 0;
    let actualAdditionalPayment = 0;

    const returnItemValue = item.price * numReturnQty;

    // 2. If EXCHANGE, validate and decrement replacement product stock (if catalog product)
    if (transactionType === 'EXCHANGE') {
      const replName = replacementProduct?.name?.trim();
      if (!replacementProduct || !replName) {
        throw new Error('Replacement product details (item name and price) are required for an exchange.');
      }

      const replacementPrice = (replacementProduct.price !== undefined && replacementProduct.price !== null && !isNaN(Number(replacementProduct.price)) && Number(replacementProduct.price) >= 0)
        ? Number(replacementProduct.price)
        : 0;

      const replacementQty = Number(replacementProduct.quantity) || 1;

      let replProdDoc = null;
      if (replacementProduct.product) {
        replProdDoc = await Product.findById(replacementProduct.product);
      }

      let availableReplStock = 0;
      let targetReplSku = replacementProduct.sku || 'GS-SAREE';
      let replVariantId = replacementProduct.variantId || null;
      let targetReplColor = replacementProduct.colorName || null;

      if (replProdDoc) {
        availableReplStock = replProdDoc.stockQuantity;
        targetReplSku = replProdDoc.sku;

        if (replVariantId) {
          const v = replProdDoc.variants.id(replVariantId);
          if (v) {
            availableReplStock = v.stockQuantity;
            targetReplSku = v.sku;
            targetReplColor = v.colorName;
          }
        }

        if (availableReplStock < replacementQty) {
          throw new Error(`Only ${availableReplStock} units available for replacement product ${replProdDoc.name}.`);
        }

        // Atomic decrement stock for replacement item
        if (replVariantId) {
          await Product.updateOne(
            { _id: replProdDoc._id, 'variants._id': replVariantId },
            {
              $inc: {
                'variants.$.stockQuantity': -replacementQty,
                stockQuantity: -replacementQty
              }
            }
          );
        } else {
          await Product.updateOne(
            { _id: replProdDoc._id },
            { $inc: { stockQuantity: -replacementQty } }
          );
        }

        // Inventory Transaction History log for Replacement item Out
        await InventoryTransaction.create({
          product: replProdDoc._id,
          variantId: replVariantId,
          colorName: targetReplColor,
          sku: targetReplSku,
          quantityChange: -replacementQty,
          stockBefore: availableReplStock,
          stockAfter: availableReplStock - replacementQty,
          transactionType: 'OFFLINE_EXCHANGE_OUT',
          referenceId: billNumber,
          source: order.source || 'offline',
          user: req.user._id
        });
      }

      const replacementTotalValue = replacementPrice * replacementQty;
      priceDifference = replacementTotalValue - returnItemValue;

      if (priceDifference > 0) {
        actualAdditionalPayment = priceDifference;
        actualRefundAmount = 0;
      } else if (priceDifference < 0) {
        actualRefundAmount = Math.abs(priceDifference);
        actualAdditionalPayment = 0;
      } else {
        actualAdditionalPayment = 0;
        actualRefundAmount = 0;
      }

      replacementItemData = {
        product: replProdDoc ? replProdDoc._id : null,
        name: replName,
        variantId: replVariantId,
        colorName: targetReplColor,
        sku: targetReplSku,
        quantity: replacementQty,
        price: replacementPrice
      };
    } else {
      // Direct RETURN
      actualRefundAmount = returnItemValue;
      actualAdditionalPayment = 0;
      priceDifference = -returnItemValue;
    }

    // 3. Generate sequential Return / Exchange ID using centralized atomic service (GS-EXC-YYYYMMDD-000001 / GS-RET-YYYYMMDD-000001)
    const returnId = transactionType === 'EXCHANGE'
      ? await generateExchangeNumber()
      : await generateReturnNumber();

    // 4. Update order details
    item.returnedQty = alreadyReturned + numReturnQty;
    if (actualRefundAmount > 0) {
      order.returnedAmount = (order.returnedAmount || 0) + actualRefundAmount;
    }

    const totalOrderedQty = order.items.reduce((sum, i) => sum + i.quantity, 0);
    const totalReturnedQty = order.items.reduce((sum, i) => sum + (i.returnedQty || 0), 0);

    if (totalReturnedQty === totalOrderedQty && transactionType === 'RETURN') {
      order.orderStatus = 'Returned';
      order.paymentStatus = 'Refunded';
    } else {
      order.orderStatus = 'Completed';
    }

    await order.save();

    // 5. Create ReturnTransaction document
    const returnDoc = await ReturnTransaction.create({
      returnId,
      transactionType,
      originalBill: billNumber,
      items: [{
        product: (returnedProdDoc && item.product) ? item.product : null,
        name: item.name,
        variantId: item.variantId,
        colorName: item.colorName,
        sku: item.sku,
        quantity: numReturnQty,
        price: item.price,
        reason
      }],
      replacementItem: replacementItemData,
      priceDifference,
      refundAmount: actualRefundAmount,
      additionalPayment: actualAdditionalPayment,
      paymentMethod: priceDifference > 0 ? paymentMethod : 'None',
      refundMethod: actualRefundAmount > 0 ? refundMethod : 'None',
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      cashier: req.user._id,
      approvingManager: approvingManagerId || undefined,
      status: 'COMPLETED',
      notes
    });

    // 6. Update cashier active shift register if present
    if (activeShift) {
      activeShift.returnsCount = (activeShift.returnsCount || 0) + 1;
      if (actualRefundAmount > 0) {
        if (refundMethod === 'Cash') activeShift.cashRefunds = (activeShift.cashRefunds || 0) + actualRefundAmount;
        else if (refundMethod === 'UPI') activeShift.upiRefunds = (activeShift.upiRefunds || 0) + actualRefundAmount;
        else if (refundMethod === 'Card') activeShift.cardRefunds = (activeShift.cardRefunds || 0) + actualRefundAmount;
        else activeShift.otherRefunds = (activeShift.otherRefunds || 0) + actualRefundAmount;
      }
      if (actualAdditionalPayment > 0) {
        if (paymentMethod === 'Cash') activeShift.cashSales = (activeShift.cashSales || 0) + actualAdditionalPayment;
        else if (paymentMethod === 'UPI') activeShift.upiSales = (activeShift.upiSales || 0) + actualAdditionalPayment;
        else if (paymentMethod === 'Card') activeShift.cardSales = (activeShift.cardSales || 0) + actualAdditionalPayment;
        else activeShift.otherSales = (activeShift.otherSales || 0) + actualAdditionalPayment;
      }
      await activeShift.save();
    }

    res.json({
      success: true,
      message: transactionType === 'EXCHANGE' ? 'Saree exchange processed successfully!' : 'Item return and refund processed successfully!',
      returnTransaction: returnDoc,
      order
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// 4.1. Get Return & Exchange Transactions history
const getReturnTransactions = async (req, res) => {
  try {
    const {
      type, // 'all', 'RETURN', 'EXCHANGE'
      search,
      startDate,
      endDate,
      page = 1,
      limit = 20
    } = req.query;

    const query = {};

    if (type && type !== 'all') {
      query.transactionType = type;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        if (startDate.includes('T')) {
          query.createdAt.$gte = new Date(startDate);
        } else {
          const [sy, sm, sd] = startDate.split('-').map(Number);
          query.createdAt.$gte = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
        }
      }
      if (endDate) {
        if (endDate.includes('T')) {
          query.createdAt.$lte = new Date(endDate);
        } else {
          const [ey, em, ed] = endDate.split('-').map(Number);
          query.createdAt.$lte = new Date(ey, em - 1, ed, 23, 59, 59, 999);
        }
      }
    }

    if (search) {
      query.$or = [
        { returnId: { $regex: search, $options: 'i' } },
        { originalBill: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { customerPhone: { $regex: search, $options: 'i' } },
        { 'items.sku': { $regex: search, $options: 'i' } },
        { 'items.name': { $regex: search, $options: 'i' } },
        { 'replacementItem.sku': { $regex: search, $options: 'i' } },
        { 'replacementItem.name': { $regex: search, $options: 'i' } }
      ];
    }

    const count = await ReturnTransaction.countDocuments(query);
    const returns = await ReturnTransaction.find(query)
      .populate('cashier', 'name')
      .populate('approvingManager', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      returns,
      page: Number(page),
      pages: Math.ceil(count / limit),
      count
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 5. Unified Sales History (Online + Offline)
const getSalesHistory = async (req, res) => {
  try {
    const {
      source,
      paymentMethod,
      startDate,
      endDate,
      search,
      page = 1,
      limit = 20
    } = req.query;

    const query = {};

    if (source) query.source = source;
    if (paymentMethod) query.paymentMethod = paymentMethod;

    // Date range filter (timezone safe)
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        if (startDate.includes('T')) {
          query.createdAt.$gte = new Date(startDate);
        } else {
          const [sy, sm, sd] = startDate.split('-').map(Number);
          query.createdAt.$gte = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
        }
      }
      if (endDate) {
        if (endDate.includes('T')) {
          query.createdAt.$lte = new Date(endDate);
        } else {
          const [ey, em, ed] = endDate.split('-').map(Number);
          query.createdAt.$lte = new Date(ey, em - 1, ed, 23, 59, 59, 999);
        }
      }
    }

    // Quick search
    if (search) {
      query.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { customerPhone: { $regex: search, $options: 'i' } },
        { 'items.name': { $regex: search, $options: 'i' } },
        { 'items.sku': { $regex: search, $options: 'i' } }
      ];
    }

    const count = await Order.countDocuments(query);
    const sales = await Order.find(query)
      .populate('user', 'name email phone')
      .populate('cashier', 'name')
      .populate('items.product', 'name sku coverImage slug sellingPrice')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      sales,
      page: Number(page),
      pages: Math.ceil(count / limit),
      count
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 6. Customers list
const getCustomersList = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const count = await Customer.countDocuments(query);
    const customers = await Customer.find(query)
      .sort({ totalSpent: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      customers,
      page: Number(page),
      pages: Math.ceil(count / limit),
      count
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 7. POS Reports & Unified Sales Analytics (Online, Walk-in, Combined)
const getPOSReports = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const query = { orderStatus: { $nin: ['Cancelled', 'Refunded'] } };

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        if (startDate.includes('T')) {
          query.createdAt.$gte = new Date(startDate);
        } else {
          const [sy, sm, sd] = startDate.split('-').map(Number);
          query.createdAt.$gte = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
        }
      }
      if (endDate) {
        if (endDate.includes('T')) {
          query.createdAt.$lte = new Date(endDate);
        } else {
          const [ey, em, ed] = endDate.split('-').map(Number);
          query.createdAt.$lte = new Date(ey, em - 1, ed, 23, 59, 59, 999);
        }
      }
    }

    const normalizePaymentMethod = (method) => {
      if (!method) return 'Other';
      const m = method.toString().trim().toUpperCase();
      if (m === 'CASH') return 'Cash';
      if (m === 'UPI') return 'UPI';
      if (m === 'CARD') return 'Card';
      if (m === 'RAZORPAY') return 'Razorpay';
      if (m === 'COD') return 'COD';
      return 'Other';
    };

    const orders = await Order.find(query);

    const stats = {
      online: { revenue: 0, grossProductRevenue: 0, productRevenue: 0, discount: 0, shippingCharges: 0, count: 0, itemsSold: 0, avgOrderValue: 0 },
      offline: { revenue: 0, grossProductRevenue: 0, productRevenue: 0, discount: 0, shippingCharges: 0, count: 0, itemsSold: 0, avgBillValue: 0 },
      combined: { revenue: 0, grossProductRevenue: 0, productRevenue: 0, discount: 0, shippingCharges: 0, count: 0, itemsSold: 0, avgValue: 0 }
    };

    const paymentsBreakdown = {
      all: { Cash: 0, UPI: 0, Card: 0, Razorpay: 0, COD: 0, Other: 0 },
      offline: { Cash: 0, UPI: 0, Card: 0, Razorpay: 0, COD: 0, Other: 0 },
      walkin: { Cash: 0, UPI: 0, Card: 0, Razorpay: 0, COD: 0, Other: 0 },
      online: { Cash: 0, UPI: 0, Card: 0, Razorpay: 0, COD: 0, Other: 0 },
      Cash: 0,
      UPI: 0,
      Card: 0,
      Razorpay: 0,
      COD: 0,
      Other: 0
    };

    const productMaps = {
      offline: new Map(),
      online: new Map(),
      all: new Map()
    };

    const manualSalesMap = new Map();
    let totalManualRevenue = 0;
    let totalManualUnits = 0;

    const trendsMap = new Map();

    for (const ord of orders) {
      const isOffline = ord.source === 'offline' || !!ord.cashier;
      const channel = isOffline ? 'offline' : 'online';

      const orderGross = ord.subTotal || 0;
      const orderDisc = ord.couponDiscount || 0;
      const discountFactor = orderGross > 0 ? Math.max(0, 1 - (orderDisc / orderGross)) : 1;
      const shipping = ord.shippingCharges || 0;

      let orderActiveUnits = 0;
      let orderNetProductRev = 0;

      for (const item of (ord.items || [])) {
        const netQty = Math.max(0, (item.quantity || 0) - (item.returnedQty || 0));
        if (netQty <= 0) continue;

        orderActiveUnits += netQty;
        const lineNetRevenue = Math.round(netQty * item.price * discountFactor);
        orderNetProductRev += lineNetRevenue;

        if (item.isManualSale) {
          const type = item.sareeType || 'Other';
          if (!manualSalesMap.has(type)) {
            manualSalesMap.set(type, {
              sareeType: type,
              quantitySold: 0,
              totalRevenue: 0
            });
          }
          const mRec = manualSalesMap.get(type);
          mRec.quantitySold += netQty;
          mRec.totalRevenue += lineNetRevenue;
          totalManualRevenue += lineNetRevenue;
          totalManualUnits += netQty;
        }

        const prodKey = String(item.product || item.sku);
        const updateMap = (targetMap) => {
          if (!targetMap.has(prodKey)) {
            targetMap.set(prodKey, {
              _id: item.product,
              name: item.name,
              sku: item.sku,
              quantitySold: 0,
              totalSales: 0
            });
          }
          const rec = targetMap.get(prodKey);
          rec.quantitySold += netQty;
          rec.totalSales += lineNetRevenue;
        };

        if (isOffline) {
          updateMap(productMaps.offline);
        } else {
          updateMap(productMaps.online);
        }
        updateMap(productMaps.all);
      }

      const orderNetTotal = orderNetProductRev + (isOffline ? 0 : shipping);

      stats[channel].revenue += orderNetTotal;
      stats[channel].grossProductRevenue += orderGross;
      stats[channel].productRevenue += orderNetProductRev;
      stats[channel].discount += orderDisc;
      stats[channel].shippingCharges += shipping;
      stats[channel].count += (orderActiveUnits > 0 || orderNetTotal > 0) ? 1 : 0;
      stats[channel].itemsSold += orderActiveUnits;

      if (orderNetTotal > 0) {
        const normMethod = normalizePaymentMethod(ord.paymentMethod);
        paymentsBreakdown.all[normMethod] = (paymentsBreakdown.all[normMethod] || 0) + orderNetTotal;
        paymentsBreakdown[normMethod] = (paymentsBreakdown[normMethod] || 0) + orderNetTotal;
        if (isOffline) {
          paymentsBreakdown.offline[normMethod] = (paymentsBreakdown.offline[normMethod] || 0) + orderNetTotal;
          paymentsBreakdown.walkin[normMethod] = (paymentsBreakdown.walkin[normMethod] || 0) + orderNetTotal;
        } else {
          paymentsBreakdown.online[normMethod] = (paymentsBreakdown.online[normMethod] || 0) + orderNetTotal;
        }
      }

      // Trends accumulator
      const orderDate = new Date(ord.createdAt);
      const dateKey = orderDate.toISOString().split('T')[0];
      if (!trendsMap.has(dateKey)) {
        trendsMap.set(dateKey, {
          date: dateKey,
          label: orderDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
          onlineRevenue: 0,
          onlineOrders: 0,
          onlineUnits: 0,
          walkinRevenue: 0,
          walkinOrders: 0,
          walkinUnits: 0,
          combinedRevenue: 0,
          combinedOrders: 0,
          combinedUnits: 0
        });
      }
      const dayTrend = trendsMap.get(dateKey);
      if (isOffline) {
        dayTrend.walkinRevenue += orderNetTotal;
        dayTrend.walkinOrders += 1;
        dayTrend.walkinUnits += orderActiveUnits;
      } else {
        dayTrend.onlineRevenue += orderNetTotal;
        dayTrend.onlineOrders += 1;
        dayTrend.onlineUnits += orderActiveUnits;
      }
      dayTrend.combinedRevenue += orderNetTotal;
      dayTrend.combinedOrders += 1;
      dayTrend.combinedUnits += orderActiveUnits;
    }

    // Compute combined totals
    stats.combined.revenue = stats.online.revenue + stats.offline.revenue;
    stats.combined.grossProductRevenue = stats.online.grossProductRevenue + stats.offline.grossProductRevenue;
    stats.combined.productRevenue = stats.online.productRevenue + stats.offline.productRevenue;
    stats.combined.discount = stats.online.discount + stats.offline.discount;
    stats.combined.shippingCharges = stats.online.shippingCharges + stats.offline.shippingCharges;
    stats.combined.count = stats.online.count + stats.offline.count;
    stats.combined.itemsSold = stats.online.itemsSold + stats.offline.itemsSold;
    stats.combined.avgValue = stats.combined.count > 0 ? Math.round(stats.combined.revenue / stats.combined.count) : 0;

    if (stats.online.count > 0) stats.online.avgOrderValue = Math.round(stats.online.revenue / stats.online.count);
    if (stats.offline.count > 0) stats.offline.avgBillValue = Math.round(stats.offline.revenue / stats.offline.count);

    const bestSellers = {
      all: Array.from(productMaps.all.values()).sort((a, b) => b.quantitySold - a.quantitySold || b.totalSales - a.totalSales).slice(0, 10),
      offline: Array.from(productMaps.offline.values()).sort((a, b) => b.quantitySold - a.quantitySold || b.totalSales - a.totalSales).slice(0, 10),
      walkin: Array.from(productMaps.offline.values()).sort((a, b) => b.quantitySold - a.quantitySold || b.totalSales - a.totalSales).slice(0, 10),
      online: Array.from(productMaps.online.values()).sort((a, b) => b.quantitySold - a.quantitySold || b.totalSales - a.totalSales).slice(0, 10)
    };

    const trends = Array.from(trendsMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      success: true,
      stats,
      paymentsBreakdown,
      bestSellers,
      trends,
      manualSales: {
        totalRevenue: totalManualRevenue,
        totalUnits: totalManualUnits,
        bySareeType: Array.from(manualSalesMap.values()).sort((a, b) => b.totalRevenue - a.totalRevenue)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 8. Daily Closing counter endpoints
const createDailyClosing = async (req, res) => {
  try {
    const {
      openingCash,
      cashSales,
      upiSales,
      cardSales,
      refunds,
      expectedCash,
      actualCash,
      notes
    } = req.body;

    const difference = actualCash - expectedCash;

    const closing = new DailyClosing({
      cashier: req.user._id,
      openingCash: Number(openingCash),
      cashSales: Number(cashSales),
      upiSales: Number(upiSales),
      cardSales: Number(cardSales),
      refunds: Number(refunds),
      expectedCash: Number(expectedCash),
      actualCash: Number(actualCash),
      difference,
      notes
    });

    await closing.save();
    res.status(201).json({ success: true, message: 'Daily counter closing saved successfully!', closing });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getDailyClosings = async (req, res) => {
  try {
    const closings = await DailyClosing.find()
      .populate('cashier', 'name')
      .sort({ createdAt: -1 })
      .limit(30);

    res.json({ success: true, closings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deletePOSSale = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Sale record not found' });
    }
    
    await Order.findByIdAndDelete(id);
    res.json({ success: true, message: 'Sale record deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getActiveShift = async (req, res) => {
  try {
    const shift = await Shift.findOne({ cashier: req.user._id, status: 'open' });
    res.json({ success: true, shift });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const startShift = async (req, res) => {
  try {
    const { openingCash } = req.body;
    if (openingCash === undefined || openingCash === null) {
      return res.status(400).json({ success: false, message: 'Opening cash is required' });
    }

    // Check if cashier already has an open shift session
    const existing = await Shift.findOne({ cashier: req.user._id, status: 'open' });
    if (existing) {
      return res.status(400).json({ success: false, message: 'You already have an active open shift session' });
    }

    const shift = new Shift({
      cashier: req.user._id,
      openingCash: Number(openingCash)
    });

    await shift.save();
    res.status(201).json({ success: true, message: 'Shift started successfully', shift });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const closeShift = async (req, res) => {
  try {
    const { actualCash, notes } = req.body;
    if (actualCash === undefined || actualCash === null) {
      return res.status(400).json({ success: false, message: 'Actual cash count is required' });
    }

    const shift = await Shift.findOne({ cashier: req.user._id, status: 'open' });
    if (!shift) {
      return res.status(400).json({ success: false, message: 'No active open shift session found to close' });
    }

    const expectedCash = Number(shift.openingCash) + Number(shift.cashSales) - Number(shift.cashRefunds);
    const difference = Number(actualCash) - expectedCash;

    shift.status = 'closed';
    shift.endTime = new Date();
    shift.expectedCash = expectedCash;
    shift.actualCash = Number(actualCash);
    shift.difference = difference;
    shift.notes = notes || '';

    await shift.save();
    res.json({ success: true, message: 'Shift closed successfully', shift });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getShiftHistory = async (req, res) => {
  try {
    const shifts = await Shift.find()
      .populate('cashier', 'name email')
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ success: true, shifts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 14. Get Tax / GST Configuration
const getTaxConfig = async (req, res) => {
  try {
    const config = await TaxConfig.getConfig();
    res.json({ success: true, config });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 15. Update Tax / GST Configuration & Master ON/OFF Switch
const updateTaxConfig = async (req, res) => {
  try {
    const {
      gstEnabled,
      gstin,
      businessName,
      businessState,
      businessStateCode,
      defaultGstRate,
      cgstRate,
      sgstRate,
      igstRate,
      defaultHsn,
      taxMode
    } = req.body;

    const config = await TaxConfig.getConfig();

    if (gstEnabled !== undefined) config.gstEnabled = Boolean(gstEnabled);
    if (gstin !== undefined) config.gstin = (gstin || '').trim().toUpperCase();
    if (businessName !== undefined) config.businessName = (businessName || 'Ganesh Sarees').trim();
    if (businessState !== undefined) config.businessState = (businessState || 'Karnataka').trim();
    if (businessStateCode !== undefined) config.businessStateCode = (businessStateCode || '').trim();
    
    // Numeric rate validations (cannot be negative)
    if (defaultGstRate !== undefined) {
      const val = Number(defaultGstRate);
      if (isNaN(val) || val < 0) {
        return res.status(400).json({ success: false, message: 'Default GST rate must be a non-negative number.' });
      }
      config.defaultGstRate = val;
    }

    if (cgstRate !== undefined) {
      const val = Number(cgstRate);
      if (isNaN(val) || val < 0) {
        return res.status(400).json({ success: false, message: 'CGST rate must be a non-negative number.' });
      }
      config.cgstRate = val;
    }

    if (sgstRate !== undefined) {
      const val = Number(sgstRate);
      if (isNaN(val) || val < 0) {
        return res.status(400).json({ success: false, message: 'SGST rate must be a non-negative number.' });
      }
      config.sgstRate = val;
    }

    if (igstRate !== undefined) {
      const val = Number(igstRate);
      if (isNaN(val) || val < 0) {
        return res.status(400).json({ success: false, message: 'IGST rate must be a non-negative number.' });
      }
      config.igstRate = val;
    }

    if (defaultHsn !== undefined) config.defaultHsn = (defaultHsn || '5007').trim();
    if (taxMode !== undefined) config.taxMode = 'inclusive';

    await config.save();
    res.json({ success: true, message: 'GST settings saved successfully', config });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 16. Generate GST Tax Report (Accounting for completed sales and return/refund deductions)
const getGSTReports = async (req, res) => {
  try {
    const { preset, startDate, endDate } = req.query;
    const taxConfig = await TaxConfig.getConfig();

    const dateFilter = {};
    const today = new Date();
    
    if (preset === 'today') {
      const start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
      const end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);
      dateFilter.createdAt = { $gte: start, $lte: end };
    } else if (preset === 'yesterday') {
      const yest = new Date(today);
      yest.setDate(yest.getDate() - 1);
      const start = new Date(yest.getFullYear(), yest.getMonth(), yest.getDate(), 0, 0, 0);
      const end = new Date(yest.getFullYear(), yest.getMonth(), yest.getDate(), 23, 59, 59, 999);
      dateFilter.createdAt = { $gte: start, $lte: end };
    } else if (preset === 'week') {
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);
      const start = new Date(weekAgo.getFullYear(), weekAgo.getMonth(), weekAgo.getDate(), 0, 0, 0);
      const end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);
      dateFilter.createdAt = { $gte: start, $lte: end };
    } else if (preset === 'month') {
      const monthAgo = new Date(today);
      monthAgo.setDate(monthAgo.getDate() - 30);
      const start = new Date(monthAgo.getFullYear(), monthAgo.getMonth(), monthAgo.getDate(), 0, 0, 0);
      const end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);
      dateFilter.createdAt = { $gte: start, $lte: end };
    } else if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        dateFilter.createdAt.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateFilter.createdAt.$lte = end;
      }
    }

    // Query completed offline POS sales
    const salesQuery = {
      source: 'offline',
      orderStatus: { $nin: ['Cancelled'] },
      ...dateFilter
    };

    const orders = await Order.find(salesQuery).sort({ createdAt: -1 });

    // Query return transactions in the same window
    const returnsQuery = { ...dateFilter };
    const returnTxs = await ReturnTransaction.find(returnsQuery);

    let totalSalesGross = 0;
    let totalRefunds = 0;
    let taxableAmount = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    let totalIgst = 0;
    let totalGst = 0;

    orders.forEach(order => {
      totalSalesGross += Number(order.totalAmount || 0);
      totalRefunds += Number(order.returnedAmount || 0);

      // Check if bill has GST snapshot
      if (order.gstDetails && order.gstDetails.gstEnabled) {
        taxableAmount += Number(order.gstDetails.taxableAmount || 0);
        totalCgst += Number(order.gstDetails.cgst || 0);
        totalSgst += Number(order.gstDetails.sgst || 0);
        totalIgst += Number(order.gstDetails.igst || 0);
        totalGst += Number(order.gstDetails.totalGst || 0);
      } else if (!order.gstDetails && taxConfig.gstEnabled) {
        // Dynamic fallback for historical orders before schema update
        const calc = calculateOrderTax(taxConfig, order.items, order.couponDiscount, order.shippingAddress?.state);
        taxableAmount += calc.taxableAmount;
        totalCgst += calc.cgst;
        totalSgst += calc.sgst;
        totalIgst += calc.igst;
        totalGst += calc.totalGst;
      } else {
        taxableAmount += Number(order.totalAmount || 0);
      }
    });

    // If refunds occurred, adjust proportionately
    if (totalRefunds > 0 && totalSalesGross > 0) {
      const refundRatio = totalRefunds / totalSalesGross;
      taxableAmount = Math.max(0, taxableAmount * (1 - refundRatio));
      totalCgst = Math.max(0, totalCgst * (1 - refundRatio));
      totalSgst = Math.max(0, totalSgst * (1 - refundRatio));
      totalIgst = Math.max(0, totalIgst * (1 - refundRatio));
      totalGst = Math.max(0, totalGst * (1 - refundRatio));
    }

    const netSales = Math.max(0, totalSalesGross - totalRefunds);

    res.json({
      success: true,
      isGstEnabled: taxConfig.gstEnabled,
      config: taxConfig,
      summary: {
        totalSales: round2(totalSalesGross),
        totalRefunds: round2(totalRefunds),
        netCollections: round2(netSales),
        taxableAmount: round2(taxableAmount),
        cgst: round2(totalCgst),
        sgst: round2(totalSgst),
        igst: round2(totalIgst),
        totalGst: round2(totalGst),
        ordersCount: orders.length,
        returnsCount: returnTxs.length
      },
      orders: orders.slice(0, 50).map(o => ({
        _id: o._id,
        orderNumber: o.orderNumber,
        createdAt: o.createdAt,
        customerName: o.customerName,
        totalAmount: o.totalAmount,
        returnedAmount: o.returnedAmount || 0,
        gstDetails: o.gstDetails || { gstEnabled: false },
        itemsCount: o.items.reduce((s, it) => s + (it.quantity || 1), 0)
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  lookupProduct,
  lookupCustomer,
  generatePOSBill,
  processPOSReturn,
  getReturnTransactions,
  getSalesHistory,
  getCustomersList,
  getPOSReports,
  createDailyClosing,
  getDailyClosings,
  deletePOSSale,
  getActiveShift,
  startShift,
  closeShift,
  getShiftHistory,
  getTaxConfig,
  updateTaxConfig,
  getGSTReports
};
