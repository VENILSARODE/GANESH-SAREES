const ActivityLog = require('../models/ActivityLog');
const mongoose = require('mongoose');

// Get all activity logs with advanced filtering and pagination
const getActivityLogs = async (req, res) => {
  try {
    const {
      search,
      module: moduleFilter,
      action,
      actionType,
      isStockOnly,
      startDate,
      endDate,
      productId,
      variantId,
      user: userFilter,
      page = 1,
      limit = 25
    } = req.query;

    const query = {};

    // 1. Search Query
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { productName: searchRegex },
        { sku: searchRegex },
        { performedByName: searchRegex },
        { reason: searchRegex },
        { activityId: searchRegex },
        { action: searchRegex }
      ];
    }

    // 2. Module Filter
    if (moduleFilter && moduleFilter.trim() && moduleFilter !== 'ALL') {
      query.module = moduleFilter.toUpperCase().trim();
    }

    // 3. Action Filter
    if (action && action.trim() && action !== 'ALL') {
      query.action = action.trim();
    }

    // 4. Action Type Filter (Restock, Adjustment, Sale, etc.)
    if (actionType && actionType.trim() && actionType !== 'ALL') {
      query.actionType = actionType.trim();
    }

    // 5. Stock Only Filter
    if (isStockOnly === 'true' || isStockOnly === true) {
      query.isStockChange = true;
    }

    // 6. Product / Variant ID Filter (for "View Audit History" modal)
    if (productId) {
      if (mongoose.Types.ObjectId.isValid(productId)) {
        query.$or = [
          { productId: new mongoose.Types.ObjectId(productId) },
          { entityId: productId },
          { entityId: new mongoose.Types.ObjectId(productId) }
        ];
      } else {
        query.productId = productId;
      }
    }

    if (variantId) {
      query.variantId = variantId;
    }

    // 7. Performed By / User Filter
    if (userFilter && userFilter.trim() && userFilter !== 'ALL') {
      if (mongoose.Types.ObjectId.isValid(userFilter)) {
        query.performedBy = new mongoose.Types.ObjectId(userFilter);
      } else {
        query.performedByName = new RegExp(userFilter.trim(), 'i');
      }
    }

    // 8. Date Range Filter
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        query.createdAt.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));
    const skip = (pageNum - 1) * limitNum;

    const [totalCount, logs] = await Promise.all([
      ActivityLog.countDocuments(query),
      ActivityLog.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('performedBy', 'name email role')
        .lean()
    ]);

    const totalPages = Math.ceil(totalCount / limitNum) || 1;

    res.json({
      success: true,
      count: totalCount,
      totalPages,
      currentPage: pageNum,
      limit: limitNum,
      logs
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get Summary Metrics for Activity Dashboard
const getActivityStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalLogs, todayLogs, restockCount, posSaleCount, adjustmentCount] = await Promise.all([
      ActivityLog.countDocuments(),
      ActivityLog.countDocuments({ createdAt: { $gte: today } }),
      ActivityLog.countDocuments({ actionType: 'Restock' }),
      ActivityLog.countDocuments({ $or: [{ actionType: 'Sale' }, { action: { $regex: /SALE/i } }] }),
      ActivityLog.countDocuments({ actionType: 'Adjustment' })
    ]);

    res.json({
      success: true,
      stats: {
        totalLogs,
        todayLogs,
        restockCount,
        posSaleCount,
        adjustmentCount
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get Single Activity Log Details
const getActivityLogById = async (req, res) => {
  try {
    const { id } = req.params;
    let log = null;

    if (mongoose.Types.ObjectId.isValid(id)) {
      log = await ActivityLog.findById(id).populate('performedBy', 'name email role').lean();
    }
    if (!log) {
      log = await ActivityLog.findOne({ activityId: id }).populate('performedBy', 'name email role').lean();
    }

    if (!log) {
      return res.status(404).json({ success: false, message: 'Activity log not found' });
    }

    res.json({ success: true, log });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getActivityLogs,
  getActivityStats,
  getActivityLogById
};
