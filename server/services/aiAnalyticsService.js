const Order = require('../models/Order');
const ReturnTransaction = require('../models/ReturnTransaction');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const User = require('../models/User');

/**
 * Aggregates real-time business metrics from MongoDB Atlas collections
 * for the AI Business Assistant.
 */
const getBusinessMetrics = async () => {
  const now = new Date();
  
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0);
  const endOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59, 999);

  const startOfThisWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7, 0, 0, 0);
  const startOfLastWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 14, 0, 0, 0);
  const endOfLastWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7, 23, 59, 59, 999);

  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

  // 1. TODAY'S SALES & ORDERS
  const todayOrders = await Order.find({
    createdAt: { $gte: startOfToday, $lte: endOfToday },
    orderStatus: { $ne: 'Cancelled' }
  });

  let todayGrossSales = 0;
  let todayOrdersCount = todayOrders.length;
  let todayOnlineOrdersCount = 0;
  let todayOfflineOrdersCount = 0;
  let todayOnlineSales = 0;
  let todayOfflineSales = 0;
  const paymentMethodsToday = {};

  todayOrders.forEach(ord => {
    const amt = ord.totalAmount || 0;
    todayGrossSales += amt;
    const isOffline = ord.source === 'offline' || !!ord.cashier;
    if (isOffline) {
      todayOfflineOrdersCount++;
      todayOfflineSales += amt;
    } else {
      todayOnlineOrdersCount++;
      todayOnlineSales += amt;
    }

    const payMethod = ord.paymentMethod || 'Other';
    paymentMethodsToday[payMethod] = (paymentMethodsToday[payMethod] || 0) + amt;
  });

  // 2. TODAY'S RETURNS
  const todayReturns = await ReturnTransaction.find({
    createdAt: { $gte: startOfToday, $lte: endOfToday }
  });

  let todayReturnsCount = todayReturns.length;
  let todayReturnAmount = todayReturns.reduce((sum, ret) => sum + (ret.refundAmount || 0), 0);

  const todayOrderReturnedSum = todayOrders.reduce((sum, ord) => sum + (ord.returnedAmount || 0), 0);
  todayReturnAmount = Math.max(todayReturnAmount, todayOrderReturnedSum);

  const todayNetRevenue = Math.max(0, todayGrossSales - todayReturnAmount);
  const todayAOV = todayOrdersCount > 0 ? Math.round(todayGrossSales / todayOrdersCount) : 0;

  // 3. YESTERDAY'S METRICS FOR COMPARISON
  const yesterdayOrders = await Order.find({
    createdAt: { $gte: startOfYesterday, $lte: endOfYesterday },
    orderStatus: { $ne: 'Cancelled' }
  });
  const yesterdayGrossSales = yesterdayOrders.reduce((sum, ord) => sum + (ord.totalAmount || 0), 0);
  const yesterdayOrdersCount = yesterdayOrders.length;

  const yesterdaySalesDiff = todayGrossSales - yesterdayGrossSales;
  const yesterdaySalesGrowthPct = yesterdayGrossSales > 0
    ? ((yesterdaySalesDiff / yesterdayGrossSales) * 100).toFixed(1)
    : (todayGrossSales > 0 ? 100 : 0);

  // 4. THIS WEEK VS LAST WEEK
  const thisWeekOrders = await Order.find({
    createdAt: { $gte: startOfThisWeek },
    orderStatus: { $ne: 'Cancelled' }
  });
  const thisWeekSales = thisWeekOrders.reduce((sum, ord) => sum + (ord.totalAmount || 0), 0);
  const thisWeekOrdersCount = thisWeekOrders.length;

  const lastWeekOrders = await Order.find({
    createdAt: { $gte: startOfLastWeek, $lte: endOfLastWeek },
    orderStatus: { $ne: 'Cancelled' }
  });
  const lastWeekSales = lastWeekOrders.reduce((sum, ord) => sum + (ord.totalAmount || 0), 0);
  const lastWeekOrdersCount = lastWeekOrders.length;

  const weekSalesDiff = thisWeekSales - lastWeekSales;
  const weekSalesGrowthPct = lastWeekSales > 0
    ? ((weekSalesDiff / lastWeekSales) * 100).toFixed(1)
    : (thisWeekSales > 0 ? 100 : 0);

  // 5. THIS MONTH VS LAST MONTH
  const thisMonthOrders = await Order.find({
    createdAt: { $gte: startOfThisMonth },
    orderStatus: { $ne: 'Cancelled' }
  });
  const thisMonthSales = thisMonthOrders.reduce((sum, ord) => sum + (ord.totalAmount || 0), 0);
  const thisMonthOrdersCount = thisMonthOrders.length;

  const lastMonthOrders = await Order.find({
    createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth },
    orderStatus: { $ne: 'Cancelled' }
  });
  const lastMonthSales = lastMonthOrders.reduce((sum, ord) => sum + (ord.totalAmount || 0), 0);
  const lastMonthOrdersCount = lastMonthOrders.length;

  const monthSalesDiff = thisMonthSales - lastMonthSales;
  const monthSalesGrowthPct = lastMonthSales > 0
    ? ((monthSalesDiff / lastMonthSales) * 100).toFixed(1)
    : (thisMonthSales > 0 ? 100 : 0);

  // 6. TOP SELLING PRODUCTS
  const topSellersAgg = await Order.aggregate([
    { $match: { orderStatus: { $ne: 'Cancelled' } } },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.product',
        name: { $first: '$items.name' },
        sku: { $first: '$items.sku' },
        totalQuantitySold: { $sum: '$items.quantity' },
        totalRevenueGenerated: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
      }
    },
    { $sort: { totalQuantitySold: -1 } },
    { $limit: 5 }
  ]);

  // 7. SLOW-MOVING PRODUCTS
  const allActiveProducts = await Product.find({ isActive: true }).select('name sku stockQuantity sellingPrice category');
  const soldProductIdsInLast30Days = new Set(
    (await Order.distinct('items.product', { createdAt: { $gte: startOfThisWeek } }))
      .map(id => id.toString())
  );

  const slowMovingProducts = allActiveProducts
    .filter(p => p.stockQuantity > 0 && !soldProductIdsInLast30Days.has(p._id.toString()))
    .slice(0, 5)
    .map(p => ({
      name: p.name,
      sku: p.sku,
      stockQuantity: p.stockQuantity,
      sellingPrice: p.sellingPrice
    }));

  // 8. CUSTOMER METRICS
  const totalCustomers = await Customer.countDocuments();
  const newCustomersToday = await Customer.countDocuments({
    createdAt: { $gte: startOfToday, $lte: endOfToday }
  });
  const registeredUserCustomers = await User.countDocuments({ role: 'customer' });

  // 9. PAYMENT METHOD ALL-TIME DISTRIBUTION
  const paymentDistributionAgg = await Order.aggregate([
    { $match: { orderStatus: { $ne: 'Cancelled' } } },
    {
      $group: {
        _id: '$paymentMethod',
        totalRevenue: { $sum: '$totalAmount' },
        count: { $sum: 1 }
      }
    },
    { $sort: { totalRevenue: -1 } }
  ]);

  return {
    asOf: now.toISOString(),
    today: {
      grossSales: todayGrossSales,
      netRevenue: todayNetRevenue,
      returnAmount: todayReturnAmount,
      ordersCount: todayOrdersCount,
      returnsCount: todayReturnsCount,
      onlineOrdersCount: todayOnlineOrdersCount,
      offlineOrdersCount: todayOfflineOrdersCount,
      onlineSales: todayOnlineSales,
      offlineSales: todayOfflineSales,
      averageOrderValue: todayAOV,
      paymentMethods: paymentMethodsToday
    },
    yesterday: {
      grossSales: yesterdayGrossSales,
      ordersCount: yesterdayOrdersCount,
      growthVsTodayPct: yesterdaySalesGrowthPct,
      salesDiffVsToday: yesterdaySalesDiff
    },
    thisWeek: {
      grossSales: thisWeekSales,
      ordersCount: thisWeekOrdersCount,
      lastWeekSales: lastWeekSales,
      lastWeekOrdersCount: lastWeekOrdersCount,
      growthVsLastWeekPct: weekSalesGrowthPct
    },
    thisMonth: {
      grossSales: thisMonthSales,
      ordersCount: thisMonthOrdersCount,
      lastMonthSales: lastMonthSales,
      lastMonthOrdersCount: lastMonthOrdersCount,
      growthVsLastMonthPct: monthSalesGrowthPct
    },
    topSellingSarees: topSellersAgg.map(t => ({
      name: t.name,
      sku: t.sku,
      quantitySold: t.totalQuantitySold,
      totalRevenue: t.totalRevenueGenerated
    })),
    slowMovingSarees: slowMovingProducts,
    customers: {
      totalCustomers: totalCustomers || registeredUserCustomers,
      newCustomersToday: newCustomersToday
    },
    paymentMethodDistribution: paymentDistributionAgg.map(p => ({
      method: p._id || 'Unknown',
      revenue: p.totalRevenue,
      ordersCount: p.count
    }))
  };
};

module.exports = { getBusinessMetrics };
