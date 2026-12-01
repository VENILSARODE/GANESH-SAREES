const Product = require('../models/Product');
const Order = require('../models/Order');
const InventoryTransaction = require('../models/InventoryTransaction');
const { logActivity } = require('../utils/auditLogger');
const mongoose = require('mongoose');

// 1. Stock Receiving (Add Stock) - Replica Set Independent
const addStock = async (req, res) => {
  const {
    productId,
    variantId,
    quantityReceived,
    supplier,
    purchaseCost,
    sellingPrice,
    notes
  } = req.body;

  if (!productId || !quantityReceived || quantityReceived <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid product or quantity received' });
  }

  try {
    const product = await Product.findById(productId);
    if (!product) {
      throw new Error('Product not found.');
    }

    let beforeStock = product.stockQuantity;
    let variantColor = undefined;
    let targetSku = product.sku;

    if (variantId) {
      const v = product.variants.id(variantId);
      if (!v) {
        throw new Error('Color variant not found on this product.');
      }
      beforeStock = v.stockQuantity;
      variantColor = v.colorName;
      targetSku = v.sku;

      // Update variant stock and price override if supplied
      v.stockQuantity += quantityReceived;
      v.stock = v.stockQuantity; // Keep color/stock sync compatibility
      if (sellingPrice) {
        v.price = Number(sellingPrice);
      }
    } else {
      product.stockQuantity += quantityReceived;
      if (sellingPrice) {
        product.sellingPrice = Number(sellingPrice);
      }
    }

    // Save product (pre-save hooks will auto-recalculate total parent stock if variants exist)
    await product.save();

    // Determine final stock after pre-save recalculation
    const freshProduct = await Product.findById(productId);
    let afterStock = freshProduct.stockQuantity;
    if (variantId) {
      const v = freshProduct.variants.id(variantId);
      afterStock = v.stockQuantity;
    }

    // Create Audit History Transaction
    await InventoryTransaction.create({
      product: productId,
      variantId,
      colorName: variantColor,
      sku: targetSku,
      quantityChange: quantityReceived,
      stockBefore: beforeStock,
      stockAfter: afterStock,
      transactionType: 'STOCK_RECEIVED',
      referenceId: supplier || 'Manual Restock',
      source: 'admin',
      user: req.user._id,
      notes: `Purchase Cost: ₹${purchaseCost || 0}. ${notes || ''}`
    });

    // Create Activity Audit Log
    await logActivity({
      action: 'STOCK_RESTOCKED',
      module: 'INVENTORY',
      entityType: 'Product',
      entityId: productId,
      productId,
      productName: freshProduct.name,
      variantId,
      variantColor,
      sku: targetSku,
      quantityChange: quantityReceived,
      previousStock: beforeStock,
      newStock: afterStock,
      actionType: 'Restock',
      reason: notes || supplier || 'Stock Receiving Restock',
      user: req.user,
      lowStockThreshold: freshProduct.lowStockThreshold || 2,
      metadata: {
        purchaseCost: purchaseCost ? Number(purchaseCost) : undefined,
        sellingPrice: sellingPrice ? Number(sellingPrice) : undefined,
        supplier
      }
    });

    res.json({
      success: true,
      message: `Successfully restocked +${quantityReceived} units for SKU: ${targetSku}`,
      product: freshProduct
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// 2. Stock Adjustment (Manual adjustments like Damaged, Lost, Found, Corrections) - Replica Set Independent
const adjustStock = async (req, res) => {
  const {
    productId,
    variantId,
    adjustment, // can be negative or positive
    reason, // 'Damaged', 'Lost', 'Found', 'Correction', 'Sample', 'Other'
    notes
  } = req.body;

  if (!productId || adjustment === 0) {
    return res.status(400).json({ success: false, message: 'Invalid Saree or adjustment value' });
  }

  try {
    const product = await Product.findById(productId);
    if (!product) {
      throw new Error('Product not found.');
    }

    let beforeStock = product.stockQuantity;
    let variantColor = undefined;
    let targetSku = product.sku;

    if (variantId) {
      const v = product.variants.id(variantId);
      if (!v) {
        throw new Error('Color variant not found on this product.');
      }
      beforeStock = v.stockQuantity;
      variantColor = v.colorName;
      targetSku = v.sku;

      // Adjust variant stock count
      if (v.stockQuantity + adjustment < 0) {
        throw new Error(`Insufficient stock. Current stock is ${v.stockQuantity}, cannot subtract ${Math.abs(adjustment)}.`);
      }
      v.stockQuantity += adjustment;
      v.stock = v.stockQuantity; // Keep sync
    } else {
      if (product.stockQuantity + adjustment < 0) {
        throw new Error(`Insufficient stock. Current stock is ${product.stockQuantity}, cannot subtract ${Math.abs(adjustment)}.`);
      }
      product.stockQuantity += adjustment;
    }

    // Save changes
    await product.save();

    // Retrieve fresh stock levels
    const freshProduct = await Product.findById(productId);
    let afterStock = freshProduct.stockQuantity;
    if (variantId) {
      const v = freshProduct.variants.id(variantId);
      afterStock = v.stockQuantity;
    }

    // Determine audit transaction type mapping based on reason
    let txType = 'STOCK_ADJUSTMENT';
    if (reason === 'Damaged') txType = 'DAMAGED';
    else if (reason === 'Lost') txType = 'LOST';

    await InventoryTransaction.create({
      product: productId,
      variantId,
      colorName: variantColor,
      sku: targetSku,
      quantityChange: adjustment,
      stockBefore: beforeStock,
      stockAfter: afterStock,
      transactionType: txType,
      referenceId: reason,
      source: 'admin',
      user: req.user._id,
      notes: notes || 'Manual Stock Correction'
    });

    // Create Activity Audit Log
    await logActivity({
      action: 'STOCK_ADJUSTED',
      module: 'INVENTORY',
      entityType: 'Product',
      entityId: productId,
      productId,
      productName: freshProduct.name,
      variantId,
      variantColor,
      sku: targetSku,
      quantityChange: adjustment,
      previousStock: beforeStock,
      newStock: afterStock,
      actionType: 'Adjustment',
      reason: `${reason || 'Manual Adjustment'}${notes ? ` - ${notes}` : ''}`,
      user: req.user,
      lowStockThreshold: freshProduct.lowStockThreshold || 2
    });

    res.json({
      success: true,
      message: `Adjusted inventory count by ${adjustment > 0 ? '+' : ''}${adjustment} (Reason: ${reason})`,
      product: freshProduct
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// 3. Get Inventory Transaction Audit History
const getInventoryHistory = async (req, res) => {
  try {
    const { type, sku, productId, variantId, startDate, endDate, page = 1, limit = 20 } = req.query;
    const query = {};

    if (type) query.transactionType = type;
    if (sku) query.sku = { $regex: sku, $options: 'i' };
    if (productId) query.product = productId;
    if (variantId) query.variantId = variantId;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const count = await InventoryTransaction.countDocuments(query);
    const history = await InventoryTransaction.find(query)
      .populate('product', 'name coverImage')
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      history,
      page: Number(page),
      pages: Math.ceil(count / limit),
      count
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 4. Unified Dashboard Stats
const getInventoryStats = async (req, res) => {
  try {
    const activeProducts = await Product.find({});
    
    let totalProducts = activeProducts.length;
    let totalVariants = 0;
    let totalUnits = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    activeProducts.forEach(p => {
      const threshold = p.lowStockThreshold !== undefined ? p.lowStockThreshold : 2;
      const hasVars = p.variants && p.variants.length > 0;
      
      if (hasVars) {
        totalVariants += p.variants.filter(v => v.isActive !== false).length;
      } else {
        totalVariants += 1;
      }

      const qty = hasVars
        ? p.variants.reduce((acc, v) => (v.isActive !== false) ? acc + (Number(v.stockQuantity) || 0) : acc, 0)
        : (Number(p.stockQuantity) || 0);
      
      totalUnits += qty;
      
      if (qty <= 0) {
        outOfStockCount++;
      } else if (qty <= threshold) {
        lowStockCount++;
      }
    });

    // Today's Sales computations
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const todaySalesData = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: startOfToday },
          orderStatus: { $nin: ['Cancelled', 'Refunded'] }
        }
      },
      {
        $group: {
          _id: '$source',
          total: { $sum: '$totalAmount' }
        }
      }
    ]);

    let todayOnlineSales = 0;
    let todayOfflineSales = 0;

    todaySalesData.forEach(s => {
      if (s._id === 'online') todayOnlineSales = s.total;
      if (s._id === 'offline') todayOfflineSales = s.total;
    });

    res.json({
      success: true,
      stats: {
        totalProducts,
        totalVariants,
        totalUnits,
        lowStockCount,
        outOfStockCount,
        todayOnlineSales,
        todayOfflineSales,
        totalSales: todayOnlineSales + todayOfflineSales
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  addStock,
  adjustStock,
  getInventoryHistory,
  getInventoryStats
};
