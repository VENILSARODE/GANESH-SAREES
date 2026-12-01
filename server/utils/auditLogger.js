const ActivityLog = require('../models/ActivityLog');
const crypto = require('crypto');

/**
 * Generate unique human-readable activity identifier
 * Format: ACT-YYYYMMDD-XXXX
 */
function generateActivityId() {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ACT-${dateStr}-${randomSuffix}`;
}

/**
 * Format color name nicely for audit display
 */
function formatColorName(color) {
  if (!color || typeof color !== 'string') return '';
  return color.trim().charAt(0).toUpperCase() + color.trim().slice(1);
}

/**
 * Centralized safe asynchronous audit logger
 * 
 * @param {Object} options Audit record options
 * @returns {Promise<Object|null>} Saved ActivityLog document or null on error
 */
async function logActivity(options = {}) {
  try {
    const {
      action,
      module = 'SYSTEM',
      entityType = 'System',
      entityId,
      productId,
      productName,
      variantId,
      variantColor,
      sku,
      previousValue,
      newValue,
      quantityChange,
      previousStock,
      newStock,
      actionType,
      reason,
      user,
      performedBy,
      performedByName,
      userRole,
      lowStockThreshold = 2,
      metadata = {}
    } = options;

    if (!action) {
      return null;
    }

    // Resolve performer identity
    let actorId = performedBy;
    let actorName = performedByName;
    let actorRole = userRole;

    if (user && typeof user === 'object') {
      actorId = user._id || user.id || actorId;
      actorName = user.name || user.username || user.email || actorName;
      actorRole = user.role || actorRole;
    }

    actorName = actorName || 'Admin';
    actorRole = actorRole || 'admin';

    // Determine if this is an inventory stock change
    const isStockChange = Boolean(
      quantityChange !== undefined ||
      previousStock !== undefined ||
      newStock !== undefined ||
      ['Restock', 'Adjustment', 'Sale'].includes(actionType) ||
      action.startsWith('STOCK_') ||
      action.includes('SALE')
    );

    // Determine normalized actionType
    let resolvedActionType = actionType;
    if (!resolvedActionType) {
      if (action.includes('RESTOCK') || action === 'STOCK_RECEIVED') {
        resolvedActionType = 'Restock';
      } else if (action.includes('ADJUST') || action === 'STOCK_ADJUSTMENT' || action === 'DAMAGED' || action === 'LOST') {
        resolvedActionType = 'Adjustment';
      } else if (action.includes('SALE') || action === 'POS_SALE' || action === 'ONLINE_SALE') {
        resolvedActionType = 'Sale';
      } else if (action.includes('STATUS')) {
        resolvedActionType = 'Status Change';
      } else if (action.includes('PRICE')) {
        resolvedActionType = 'Price Change';
      } else if (action.includes('CREATE') || action.includes('ADD')) {
        resolvedActionType = 'Creation';
      } else if (action.includes('DELETE') || action.includes('REMOVE')) {
        resolvedActionType = 'Deletion';
      } else {
        resolvedActionType = isStockChange ? 'Manual update' : 'General Update';
      }
    }

    const activityData = {
      activityId: generateActivityId(),
      action,
      module,
      entityType,
      entityId,
      productId,
      productName,
      variantId,
      variantColor: formatColorName(variantColor),
      sku,
      previousValue,
      newValue,
      quantityChange: quantityChange !== undefined ? Number(quantityChange) : undefined,
      previousStock: previousStock !== undefined ? Number(previousStock) : undefined,
      newStock: newStock !== undefined ? Number(newStock) : undefined,
      actionType: resolvedActionType,
      reason: reason || undefined,
      performedBy: actorId,
      performedByName: actorName,
      userRole: actorRole,
      isStockChange,
      metadata: metadata && Object.keys(metadata).length > 0 ? metadata : undefined
    };

    const savedLog = await ActivityLog.create(activityData);

    // Auto-detect threshold transitions for stock changes
    if (isStockChange && newStock !== undefined && previousStock !== undefined) {
      // 1. Became Out of Stock
      if (newStock <= 0 && previousStock > 0) {
        await ActivityLog.create({
          activityId: generateActivityId(),
          action: 'STOCK_OUT_OF_STOCK',
          module: 'INVENTORY',
          entityType: 'Product',
          entityId: productId || entityId,
          productId,
          productName,
          variantId,
          variantColor: formatColorName(variantColor),
          sku,
          previousStock,
          newStock,
          actionType: 'Status Change',
          reason: `Stock reached 0 for SKU: ${sku || productName}`,
          performedBy: actorId,
          performedByName: 'System Alert',
          userRole: 'system',
          isStockChange: true
        });
      }
      // 2. Became Low Stock
      else if (newStock <= lowStockThreshold && previousStock > lowStockThreshold && newStock > 0) {
        await ActivityLog.create({
          activityId: generateActivityId(),
          action: 'STOCK_LOW_WARNING',
          module: 'INVENTORY',
          entityType: 'Product',
          entityId: productId || entityId,
          productId,
          productName,
          variantId,
          variantColor: formatColorName(variantColor),
          sku,
          previousStock,
          newStock,
          actionType: 'Status Change',
          reason: `Stock dropped to ${newStock} (Low stock limit: ${lowStockThreshold}) for SKU: ${sku || productName}`,
          performedBy: actorId,
          performedByName: 'System Alert',
          userRole: 'system',
          isStockChange: true
        });
      }
      // 3. Returned to Stock
      else if (newStock > 0 && previousStock <= 0) {
        await ActivityLog.create({
          activityId: generateActivityId(),
          action: 'STOCK_RETURNED',
          module: 'INVENTORY',
          entityType: 'Product',
          entityId: productId || entityId,
          productId,
          productName,
          variantId,
          variantColor: formatColorName(variantColor),
          sku,
          previousStock,
          newStock,
          actionType: 'Status Change',
          reason: `Product returned to stock (+${newStock} units) for SKU: ${sku || productName}`,
          performedBy: actorId,
          performedByName: 'System Alert',
          userRole: 'system',
          isStockChange: true
        });
      }
    }

    return savedLog;
  } catch (err) {
    // Non-blocking logging failure
    console.error('AuditLogger error:', err.message);
    return null;
  }
}

module.exports = {
  logActivity,
  generateActivityId
};
