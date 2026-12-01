const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const Counter = require('../models/Counter');
const Order = require('../models/Order');

/**
 * Migration Script: Initialize Single Continuous Counter for POS Bills ('pos_bill')
 * 
 * Objectives:
 * 1. Inspect existing date-specific counters (pos_bill_YYYYMMDD) and legacy counters.
 * 2. Inspect existing POS orders to determine the highest issued sequence number.
 * 3. Idempotently create/verify the permanent 'pos_bill' counter document.
 * 4. Guarantee no previously issued sequence number is reused.
 * 5. Clean up obsolete date-specific counters, keeping only 'pos_bill' for POS billing.
 */
async function migratePOSCounter() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI is not set in environment or server/.env');
  }

  console.log('Connecting to MongoDB Atlas...');
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
  console.log('Connected to database:', mongoose.connection.name);

  console.log('\n--- Step 1: Inspecting Existing Date-Specific & Legacy Counters ---');
  const allCounters = await Counter.find({}).lean();
  const posDateCounters = allCounters.filter(c => c.id && c.id.startsWith('pos_bill_'));
  const legacyCounter = allCounters.find(c => c.id === 'offline_bill');

  let highestCounterSeq = 0;
  let totalHistoricalBillsAcrossDates = 0;

  for (const c of posDateCounters) {
    console.log(`Found date counter [${c.id}]: seq = ${c.seq}`);
    if (typeof c.seq === 'number') {
      totalHistoricalBillsAcrossDates += c.seq;
      if (c.seq > highestCounterSeq) {
        highestCounterSeq = c.seq;
      }
    }
  }

  if (legacyCounter) {
    console.log(`Found legacy counter [${legacyCounter.id}]: seq = ${legacyCounter.seq}`);
    if (typeof legacyCounter.seq === 'number' && legacyCounter.seq > highestCounterSeq) {
      highestCounterSeq = legacyCounter.seq;
    }
  }

  console.log(`Highest sequence from counter documents: ${highestCounterSeq}`);
  console.log(`Total cumulative bills across all date counters: ${totalHistoricalBillsAcrossDates}`);

  console.log('\n--- Step 2: Inspecting Historical POS Sales Records ---');
  const posOrders = await Order.find({ source: 'offline' }).select('orderNumber createdAt').lean();
  console.log(`Total offline orders in database: ${posOrders.length}`);

  let highestOrderSeq = 0;
  for (const o of posOrders) {
    if (o.orderNumber) {
      // Matches GS-POS-YYYYMMDD-XXXXXX
      const m1 = o.orderNumber.match(/GS-POS-\d{8}-(\d+)/);
      if (m1) {
        const num = parseInt(m1[1], 10);
        if (num > highestOrderSeq) highestOrderSeq = num;
      }
      // Matches YYMMDD-XXXXX
      const m2 = o.orderNumber.match(/^\d{6}-(\d{5})$/);
      if (m2) {
        const num = parseInt(m2[1], 10);
        if (num > highestOrderSeq) highestOrderSeq = num;
      }
    }
  }
  console.log(`Highest sequence extracted from order records: ${highestOrderSeq}`);

  // Safe baseline determination:
  const targetSeq = Math.max(highestCounterSeq, highestOrderSeq, 6);
  console.log(`\nDetermined safe baseline sequence: ${targetSeq}`);

  console.log('\n--- Step 3: Idempotent Initialization of Permanent Counter (pos_bill) ---');
  let permanentCounter = await Counter.findOne({ id: 'pos_bill' });

  if (!permanentCounter) {
    permanentCounter = await Counter.create({ id: 'pos_bill', seq: targetSeq });
    console.log(`✓ Created new permanent counter [id: "pos_bill"] with seq = ${permanentCounter.seq}`);
  } else {
    console.log(`Permanent counter [id: "pos_bill"] already exists with seq = ${permanentCounter.seq}`);
    if (permanentCounter.seq < targetSeq) {
      permanentCounter.seq = targetSeq;
      await permanentCounter.save();
      console.log(`✓ Updated permanent counter [id: "pos_bill"] seq to safe baseline ${targetSeq}`);
    } else {
      console.log(`✓ Permanent counter [id: "pos_bill"] at or above baseline (seq = ${permanentCounter.seq}). Preserved.`);
    }
  }

  const nextSeq = permanentCounter.seq + 1;
  const nextSeqStr = String(nextSeq).padStart(5, '0');
  console.log(`\nNext POS bill issued will receive sequence: ${nextSeqStr} (e.g., YYMMDD-${nextSeqStr})`);

  console.log('\n--- Step 4: Removal of Obsolete Date-Specific Counters ---');
  const deleteResult = await Counter.deleteMany({ id: { $regex: /^pos_bill_\d{8}$/ } });
  if (deleteResult.deletedCount > 0) {
    console.log(`✓ Cleaned up ${deleteResult.deletedCount} obsolete date-specific POS bill counters.`);
  } else {
    console.log('✓ Zero obsolete date-specific counters found. Only single permanent counter "pos_bill" exists.');
  }

  await mongoose.disconnect();
  console.log('\n✓ Migration completed successfully.');
  return {
    targetSeq,
    currentSeq: permanentCounter.seq,
    nextSeq,
    deletedCount: deleteResult.deletedCount
  };
}

if (require.main === module) {
  migratePOSCounter()
    .then(() => process.exit(0))
    .catch(err => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}

module.exports = migratePOSCounter;
