const Counter = require('../models/Counter');
const Order = require('../models/Order');
const ReturnTransaction = require('../models/ReturnTransaction');

/**
 * Returns YYYYMMDD string in Indian Standard Time (IST / Asia/Kolkata)
 * Guarantees date consistency matching Ganesh Sarees store location.
 */
const getDateString = (date = new Date()) => {
  const d = date instanceof Date ? date : new Date(date);
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(d).replace(/-/g, '');
};

/**
 * Returns YYMMDD string in Indian Standard Time (IST / Asia/Kolkata)
 * e.g., '261029' for 29 October 2026.
 */
const getYYMMDDString = (date = new Date()) => {
  const fullDate = getDateString(date);
  return fullDate.slice(2);
};

/**
 * Ensures the single continuous 'pos_bill' counter is initialized with a safe baseline
 * to prevent race conditions or sequence reuse before manual migration runs.
 */
const ensurePOSBillCounterInitialized = async () => {
  const existing = await Counter.findOne({ id: 'pos_bill' });
  if (existing) {
    return existing;
  }

  // Determine highest previously issued sequence from existing date-specific counters
  const oldDateCounters = await Counter.find({ id: { $regex: /^pos_bill_\d{8}$/ } });
  let baselineSeq = 0;
  for (const c of oldDateCounters) {
    if (typeof c.seq === 'number' && c.seq > baselineSeq) {
      baselineSeq = c.seq;
    }
  }

  // Also check legacy 'offline_bill' counter
  const legacyCounter = await Counter.findOne({ id: 'offline_bill' });
  if (legacyCounter && typeof legacyCounter.seq === 'number' && legacyCounter.seq > baselineSeq) {
    baselineSeq = legacyCounter.seq;
  }

  try {
    return await Counter.findOneAndUpdate(
      { id: 'pos_bill' },
      { $setOnInsert: { seq: baselineSeq } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  } catch (err) {
    return await Counter.findOne({ id: 'pos_bill' });
  }
};

/**
 * 1. Offline POS Billing
 * Format: YYMMDD-XXXXX (e.g. 261029-00001)
 * Permanent continuous atomic counter: id: 'pos_bill'
 * Does NOT reset daily. Supported range: 00001 - 99999.
 */
const generatePOSBillNumber = async (date = new Date()) => {
  const yymmdd = getYYMMDDString(date);
  const counterId = 'pos_bill';

  // Ensure baseline exists safely without race conditions
  await ensurePOSBillCounterInitialized();

  // Loop with collision safety in case a document with this number already exists
  for (let attempt = 0; attempt < 100; attempt++) {
    const counter = await Counter.findOneAndUpdate(
      { id: counterId },
      { $inc: { seq: 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    // Safeguard: Ensure sequence stays within the 5-digit limit (00001 - 99999)
    if (counter.seq > 99999) {
      throw new Error(
        `POS bill sequence limit reached (${counter.seq}/99999). Cannot issue bill number beyond 99999.`
      );
    }

    const seqStr = String(counter.seq).padStart(5, '0');
    const billNumber = `${yymmdd}-${seqStr}`;

    // Verify uniqueness against database to guarantee zero collisions
    const exists = await Order.exists({ orderNumber: billNumber });
    if (!exists) {
      return billNumber;
    }
  }

  throw new Error('Failed to generate a unique POS bill number after maximum retry attempts.');
};

/**
 * Atomic, concurrency-safe sequential reference generator for non-POS transactions
 * (Online Orders, Returns, Exchanges - keeps daily reset behavior)
 */
const generateReference = async ({ prefix, typeKey, modelType, date = new Date() }) => {
  const dateStr = getDateString(date);
  const counterId = `${typeKey}_${dateStr}`;

  for (let attempt = 0; attempt < 100; attempt++) {
    const counter = await Counter.findOneAndUpdate(
      { id: counterId },
      { $inc: { seq: 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    const seqStr = String(counter.seq).padStart(6, '0');
    const referenceNumber = `GS-${prefix}-${dateStr}-${seqStr}`;

    let exists = false;
    if (modelType === 'Order') {
      exists = await Order.exists({ orderNumber: referenceNumber });
    } else if (modelType === 'ReturnTransaction') {
      exists = await ReturnTransaction.exists({ returnId: referenceNumber });
    }

    if (!exists) {
      return referenceNumber;
    }
  }

  const fallbackSeq = Date.now().toString().slice(-6);
  return `GS-${prefix}-${dateStr}-${fallbackSeq}`;
};

/**
 * 2. Online Orders
 * Format: GS-ONL-YYYYMMDD-000001
 */
const generateOnlineOrderNumber = async (date = new Date()) => {
  return generateReference({
    prefix: 'ONL',
    typeKey: 'onl_order',
    modelType: 'Order',
    date
  });
};

/**
 * 3. Exchange Receipts
 * Format: GS-EXC-YYYYMMDD-000001
 */
const generateExchangeNumber = async (date = new Date()) => {
  return generateReference({
    prefix: 'EXC',
    typeKey: 'exc_receipt',
    modelType: 'ReturnTransaction',
    date
  });
};

/**
 * 4. Return References
 * Format: GS-RET-YYYYMMDD-000001
 */
const generateReturnNumber = async (date = new Date()) => {
  return generateReference({
    prefix: 'RET',
    typeKey: 'ret_voucher',
    modelType: 'ReturnTransaction',
    date
  });
};

module.exports = {
  getDateString,
  getYYMMDDString,
  ensurePOSBillCounterInitialized,
  generatePOSBillNumber,
  generateOnlineOrderNumber,
  generateExchangeNumber,
  generateReturnNumber
};
