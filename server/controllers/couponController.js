const Coupon = require('../models/Coupon');
const { logActivity } = require('../utils/auditLogger');

const getCoupons = async (req, res) => {
  try {
    const { isActive } = req.query;
    const query = {};
    if (isActive !== undefined && isActive !== 'all') {
      query.isActive = isActive === 'true';
    }

    const coupons = await Coupon.find(query).sort({ createdAt: -1 });
    res.json({ success: true, coupons });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const validateCoupon = async (req, res) => {
  const { code, amount } = req.body;

  try {
    const coupon = await Coupon.findOne({ code: code.toUpperCase() });

    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Invalid coupon code' });
    }

    if (!coupon.isActive) {
      return res.status(400).json({ success: false, message: 'Coupon is inactive' });
    }

    if (new Date() > new Date(coupon.expiryDate)) {
      return res.status(400).json({ success: false, message: 'Coupon has expired' });
    }

    if (coupon.usesCount >= coupon.usageLimit) {
      return res.status(400).json({ success: false, message: 'Coupon usage limit reached' });
    }

    if (amount < coupon.minPurchase) {
      return res.status(400).json({
        success: false,
        message: `Minimum purchase of ₹${coupon.minPurchase} is required to use this coupon.`
      });
    }

    let discount = 0;
    if (coupon.discountType === 'percentage') {
      discount = (amount * coupon.discountValue) / 100;
      if (coupon.maxDiscount && discount > coupon.maxDiscount) {
        discount = coupon.maxDiscount;
      }
    } else {
      discount = coupon.discountValue;
    }

    res.json({
      success: true,
      message: 'Coupon applied successfully',
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountAmount: discount
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createCoupon = async (req, res) => {
  const { code, description, discountType, discountValue, minPurchase, maxDiscount, expiryDate, usageLimit, isActive } = req.body;

  console.log(`[COUPON DEBUG] Coupon creation request received: ${code}`);

  try {
    const exists = await Coupon.findOne({ code: code.toUpperCase() });
    if (exists) {
      return res.status(400).json({ success: false, message: 'Coupon code already exists' });
    }

    const coupon = new Coupon({
      code: code.toUpperCase(),
      description,
      discountType,
      discountValue: Number(discountValue),
      minPurchase: Number(minPurchase || 0),
      maxDiscount: maxDiscount ? Number(maxDiscount) : undefined,
      expiryDate: new Date(expiryDate),
      usageLimit: Number(usageLimit || 100),
      isActive: isActive === 'true' || isActive === true
    });

    const savedCoupon = await coupon.save();

    const dbName = Coupon.db.name;
    const collectionName = Coupon.collection.name;

    console.log(`[COUPON DEBUG] Coupon successfully saved: ${savedCoupon.code}`);
    console.log(`[COUPON DEBUG] Coupon ID: ${savedCoupon._id}`);
    console.log(`[COUPON DEBUG] Database name: ${dbName}`);
    console.log(`[COUPON DEBUG] Collection name: ${collectionName}`);

    await logActivity({
      action: 'COUPON_CREATED',
      module: 'COUPONS',
      entityType: 'Coupon',
      entityId: savedCoupon._id,
      newValue: { code: savedCoupon.code, discountType: savedCoupon.discountType, discountValue: savedCoupon.discountValue },
      actionType: 'Creation',
      reason: `Coupon created: ${savedCoupon.code} (${savedCoupon.discountValue}${savedCoupon.discountType === 'percentage' ? '%' : ' OFF'})`,
      user: req.user
    });

    res.status(201).json({
      success: true,
      coupon: savedCoupon,
      storageInfo: {
        databaseName: dbName,
        collectionName: collectionName
      }
    });
  } catch (error) {
    console.error(`[COUPON DEBUG ERROR] Failed to create coupon: ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateCoupon = async (req, res) => {
  const { id } = req.params;
  const { description, discountType, discountValue, minPurchase, maxDiscount, expiryDate, usageLimit, isActive } = req.body;

  try {
    const coupon = await Coupon.findById(id);

    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Coupon not found' });
    }

    const prevValue = {
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      isActive: coupon.isActive
    };

    if (description !== undefined) coupon.description = description;
    if (discountType !== undefined) coupon.discountType = discountType;
    if (discountValue !== undefined) coupon.discountValue = Number(discountValue);
    if (minPurchase !== undefined) coupon.minPurchase = Number(minPurchase);
    if (maxDiscount !== undefined) coupon.maxDiscount = maxDiscount ? Number(maxDiscount) : undefined;
    if (expiryDate !== undefined) coupon.expiryDate = new Date(expiryDate);
    if (usageLimit !== undefined) coupon.usageLimit = Number(usageLimit);
    if (isActive !== undefined) coupon.isActive = isActive === 'true' || isActive === true;

    const updatedCoupon = await coupon.save();

    await logActivity({
      action: 'COUPON_UPDATED',
      module: 'COUPONS',
      entityType: 'Coupon',
      entityId: updatedCoupon._id,
      previousValue: prevValue,
      newValue: {
        discountType: updatedCoupon.discountType,
        discountValue: updatedCoupon.discountValue,
        isActive: updatedCoupon.isActive
      },
      actionType: 'General Update',
      reason: `Coupon updated: ${updatedCoupon.code}`,
      user: req.user
    });

    res.json({ success: true, coupon: updatedCoupon });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteCoupon = async (req, res) => {
  try {
    const { id } = req.params;
    const coupon = await Coupon.findById(id);
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Coupon not found' });
    }
    await Coupon.findByIdAndDelete(id);

    await logActivity({
      action: 'COUPON_DELETED',
      module: 'COUPONS',
      entityType: 'Coupon',
      entityId: coupon._id,
      actionType: 'Deletion',
      reason: `Coupon deleted: ${coupon.code}`,
      user: req.user
    });

    res.json({ success: true, message: 'Coupon deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getCoupons,
  validateCoupon,
  createCoupon,
  updateCoupon,
  deleteCoupon
};
