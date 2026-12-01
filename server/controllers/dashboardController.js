const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');

const getDashboardMetrics = async (req, res) => {
  try {
    // 1. Total revenue & source breakdown (sum totalAmount of orders that are not Cancelled or Refunded)
    const revenueData = await Order.aggregate([
      {
        $match: {
          orderStatus: { $nin: ['Cancelled', 'Refunded'] },
          paymentStatus: { $in: ['Paid', 'Pending'] } // include COD pending delivery and paid sales
        }
      },
      {
        $project: {
          totalAmount: 1,
          resolvedSource: {
            $ifNull: [
              '$source',
              { $cond: [{ $ifNull: ['$cashier', false] }, 'offline', 'online'] }
            ]
          }
        }
      },
      {
        $group: {
          _id: '$resolvedSource',
          revenue: { $sum: '$totalAmount' },
          count: { $sum: 1 }
        }
      }
    ]);

    let totalRevenue = 0;
    let onlineRevenue = 0;
    let onlineOrdersCount = 0;
    let offlineRevenue = 0;
    let offlineOrdersCount = 0;

    revenueData.forEach(r => {
      totalRevenue += r.revenue || 0;
      if (r._id === 'offline') {
        offlineRevenue += r.revenue || 0;
        offlineOrdersCount += r.count || 0;
      } else {
        onlineRevenue += r.revenue || 0;
        onlineOrdersCount += r.count || 0;
      }
    });

    // 2. Counts
    const totalOrders = await Order.countDocuments({ orderStatus: { $ne: 'Cancelled' } });
    const totalProducts = await Product.countDocuments();
    const totalCustomers = await User.countDocuments({ role: 'customer' });

    // 3. Stock metrics
    const activeProducts = await Product.find({ isActive: true }).populate('category', 'name');
    const lowStockProducts = [];
    const outOfStockProducts = [];
    const defaultLowStockThreshold = 5;

    for (const prod of activeProducts) {
      let totalStock = 0;
      if (prod.variants && prod.variants.length > 0) {
        totalStock = prod.variants.reduce((acc, v) => v.isActive ? acc + v.stockQuantity : acc, 0);
      } else {
        totalStock = prod.stockQuantity;
      }

      if (totalStock === 0) {
        outOfStockProducts.push(prod);
      } else if (totalStock <= (prod.lowStockThreshold || defaultLowStockThreshold)) {
        lowStockProducts.push(prod);
      }
    }

    // 4. Recent orders (limit 5)
    const recentOrders = await Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(5);

    // 5. Best selling products (aggregate)
    const bestSellersAgg = await Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          sku: { $first: '$items.sku' },
          coverImage: { $first: '$items.coverImage' },
          quantitySold: { $sum: '$items.quantity' },
          totalSalesValue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
        }
      },
      { $sort: { quantitySold: -1 } },
      { $limit: 5 }
    ]);

    res.json({
      success: true,
      metrics: {
        totalRevenue,
        onlineRevenue,
        onlineOrdersCount,
        offlineRevenue,
        offlineOrdersCount,
        totalOrders,
        totalProducts,
        totalCustomers,
        lowStockCount: lowStockProducts.length,
        outOfStockCount: outOfStockProducts.length,
        lowStockProducts,
        outOfStockProducts,
        recentOrders,
        bestSellers: bestSellersAgg
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getDashboardMetrics
};
