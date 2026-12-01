# Ganesh Sarees — Complete Database Structure, Integrity & Security Audit Report

**Audit Date**: October 19, 2026  
**Auditor**: Antigravity Database Security & Architecture Auditor  
**Audit Scope**: Full Database Inspection (Live MongoDB Atlas Cluster & Backend Source Code)  
**Execution Mode**: **Strictly Read-Only** (Zero Writes, Zero Schema Alterations, Zero Record Mutations)  
**Target Repository**: `ganesh-sarees`  

---

## Table of Contents
- [A. Executive Summary](#a-executive-summary)
- [B. Database Technology & Environment Configuration](#b-database-technology--environment-configuration)
- [C. Collection Inventory & Schema Overview](#c-collection-inventory--schema-overview)
- [D. Relationships Between Collections](#d-relationships-between-collections)
- [E. Data Validation & Consistency Findings](#e-data-validation--consistency-findings)
- [F. POS Billing & Financial Integrity Findings](#f-pos-billing--financial-integrity-findings)
- [G. Inventory & Stock Consistency Findings](#g-inventory--stock-consistency-findings)
- [H. Returns & Exchanges Findings](#h-returns--exchanges-findings)
- [I. Indexing & Performance Findings](#i-indexing--performance-findings)
- [J. Transaction & Concurrency Findings](#j-transaction--concurrency-findings)
- [K. Security Findings](#k-security-findings)
- [L. Backup & Recovery Findings](#l-backup--recovery-findings)
- [M. Audit Logging & Traceability Findings](#m-audit-logging--traceability-findings)
- [N. Issues Found in Source Code](#n-issues-found-in-source-code)
- [O. Issues Confirmed in Live Data](#o-issues-confirmed-in-live-data)
- [P. Areas That Could Not Be Verified and Why](#p-areas-that-could-not-be-verified-and-why)
- [Q. Recommended Fixes (Ranked by Severity)](#q-recommended-fixes-ranked-by-severity)
- [R. Suggested Testing Plan for Each Fix](#r-suggested-testing-plan-for-each-fix)

---

## A. Executive Summary

This comprehensive audit evaluates the structural design, data integrity, concurrency controls, indexing strategies, financial calculations, and security posture of the Ganesh Sarees database system. Ganesh Sarees operates a dual-channel retail model comprising an online e-commerce storefront and a physical retail Point-of-Sale (POS) counter terminal.

The audit was conducted by inspecting both the live production MongoDB Atlas database cluster (`ganesh-sarees` on `ac-wmy4vk1-shard-00-02.wvichoq.mongodb.net`) and the backend application source code in `server/`.

### Summary of Key Findings:
1. **Authoritative Database Confirmed**: The application connects strictly to a cloud-hosted MongoDB Atlas replica set running Mongoose 8.3.1. No silent fallbacks to local MongoDB, SQLite, in-memory caches, or mock storage exist. Connection failure causes an immediate graceful server termination.
2. **21 Collections Audited**: 19 collections correspond directly to active Mongoose models; 2 collections (`otpchallenges`, `otpratelimits`) are orphaned historical artifacts with 0 documents.
3. **Confirmed Inventory Desynchronization Bug**: A critical bug in `server/controllers/orderController.js:393` causes parent product stock (`Product.stockQuantity`) to drift from variant stock (`Product.variants[].stockQuantity`) upon order cancellation. This bug was **empirically confirmed in live Atlas data** for multiple active products (e.g., `GS-DES-004` and `GS-BAN-005`).
4. **Dangerous POS Deletion Endpoint**: `server/controllers/posController.js:1311` exposes a hard delete (`findByIdAndDelete`) that destroys finalized tax invoices without restoring inventory, reversing customer lifetime spend, logging to `ActivityLog`, or writing to `InventoryTransaction`.
5. **Absence of Multi-Document ACID Transactions**: Core business workflows (billing, stock decrements, customer loyalty accumulation, and inventory transactions) execute as disjoint database operations rather than within MongoDB session transactions (`session.startTransaction()`).
6. **Severe Index Deficits**: Critical high-volume query paths on `orders` (100 documents), `inventorytransactions` (116 documents), `products` (33 documents), and `reviews` (3 documents) lack indexes, causing queries to trigger full collection scans (`COLLSCAN`).
7. **Financial Math Consistency**: Live inspection of all 100 historical orders revealed 0 mathematical discrepancies in inclusive GST calculation; line items and totals match expected tax formulas.

---

## B. Database Technology & Environment Configuration

| Parameter | Configuration / Audit Finding |
| :--- | :--- |
| **Database Technology** | MongoDB Cloud Database (MongoDB Atlas) |
| **Deployment Architecture** | Multi-node Replica Set (Shard cluster: `ac-wmy4vk1-shard-00-02.wvichoq.mongodb.net`) |
| **ODM / Driver** | Mongoose v8.3.1 on MongoDB Node.js Driver v6.5.0 |
| **Database Name** | `ganesh-sarees` |
| **Connection Security** | TLS/SSL encrypted connection string (`mongodb+srv://...`) |
| **Connection Timeout** | `serverSelectionTimeoutMS: 10000` (10 seconds) enforced in `server/config/db.js` |
| **Localhost Prevention** | `server/config/db.js` explicitly inspects `MONGO_URI` and throws fatal error if localhost/127.0.0.1 is targeted |
| **Fallback Mechanism** | **None**. `process.exit(1)` triggers on connection error; no mock data or memory fallback |
| **Data Plane Access** | Backend Node.js server hosted on Render (`ganeshsarees-backend.onrender.com`); frontend accesses DB strictly via backend REST APIs |

---

## C. Collection Inventory & Schema Overview

Live Atlas inspection confirmed **21 collections**.

| # | Collection Name | Live Docs | Primary Indexes | Associated Mongoose Model | Purpose |
| :--- | :--- | :---: | :--- | :--- | :--- |
| 1 | `inventorytransactions` | 116 | `_id_` | `InventoryTransaction.js` | Stock movement audit trail (inbound, outbound, adjust) |
| 2 | `orders` | 100 | `_id_`, `orderNumber_1` (unique) | `Order.js` | Unified sales invoices (online e-commerce & offline POS) |
| 3 | `activitylogs` | 48 | `_id_` + 9 secondary indexes | `ActivityLog.js` | Administrative action audit logging |
| 4 | `products` | 33 | `_id_`, `productId_1`, `sku_1`, `slug_1` | `Product.js` | Saree catalog with color variants, specs, and pricing |
| 5 | `counters` | 16 | `_id_`, `id_1` (unique) | `Counter.js` | Sequential auto-increment IDs (POS bills, returns, SKUs) |
| 6 | `categories` | 13 | `_id_`, `name_1`, `slug_1`, `code_1` | `Category.js` | Saree categories (Banarasi, Silk, Chanderi, etc.) |
| 7 | `customers` | 11 | `_id_`, `phone_1` (unique) | `Customer.js` | POS counter customer CRM profiles & loyalty tracking |
| 8 | `shifts` | 11 | `_id_` | `Shift.js` | Legacy cashier register opening/closing sessions |
| 9 | `carts` | 6 | `_id_`, `user_1` (unique) | `Cart.js` | Customer shopping carts |
| 10 | `wishlists` | 6 | `_id_`, `user_1` (unique) | `Wishlist.js` | Customer wishlists |
| 11 | `coupons` | 6 | `_id_`, `code_1` (unique) | `Coupon.js` | Promotional discount vouchers |
| 12 | `users` | 5 | `_id_`, `email_1`, `phone_1` | `User.js` | User authentication & RBAC roles |
| 13 | `collections` | 5 | `_id_`, `name_1`, `slug_1` | `Collection.js` | Featured marketing collections (Bridal, Festive, etc.) |
| 14 | `returntransactions` | 4 | `_id_`, `returnId_1`, `originalBill_1` | `ReturnTransaction.js` | POS return and exchange records |
| 15 | `banners` | 4 | `_id_` | `Banner.js` | Storefront homepage promotional banners |
| 16 | `reviews` | 3 | `_id_` | `Review.js` | Customer product ratings & reviews |
| 17 | `settings` | 1 | `_id_` | `Setting.js` | Singleton store configuration (contact, online selling flag) |
| 18 | `taxconfigs` | 1 | `_id_` | `TaxConfig.js` | Singleton GST tax settings, rates, HSN, and state code |
| 19 | `dailyclosings` | 0 | `_id_` | `DailyClosing.js` | End-of-day register balancing records |
| 20 | `otpchallenges` | 0 | `_id_`, `expiresAt_1`, `phone_1_...` | *None (Orphaned)* | Historical OTP challenges with TTL index |
| 21 | `otpratelimits` | 0 | `_id_`, `expiresAt_1`, `phone_1_...` | *None (Orphaned)* | Historical OTP rate limits with TTL index |

---

## D. Relationships Between Collections

```mermaid
erDiagram
    USERS ||--o{ ORDERS : "places (online user / cashier)"
    CUSTOMERS ||--o{ ORDERS : "associated with (offline customer)"
    ORDERS ||--|{ ORDER_ITEMS : "contains"
    PRODUCTS ||--|{ PRODUCT_VARIANTS : "has subdocuments"
    ORDER_ITEMS }o--|| PRODUCTS : "references product ID"
    CATEGORIES ||--o{ PRODUCTS : "categorizes"
    COLLECTIONS ||--o{ PRODUCTS : "groups"
    ORDERS ||--o{ RETURN_TRANSACTIONS : "referenced via originalBill (string)"
    PRODUCTS ||--o{ INVENTORY_TRANSACTIONS : "tracks stock changes"
    USERS ||--o{ ACTIVITY_LOGS : "performedBy"
    USERS ||--o{ CARTS : "owns"
    USERS ||--o{ WISHLISTS : "owns"
    USERS ||--o{ REVIEWS : "writes"
    PRODUCTS ||--o{ REVIEWS : "receives"
```

### Relational Integrity Analysis:
1. **`Order.customer` vs `Order.user`**:
   - For `source: 'online'`, `order.user` links to `User._id` (storefront authenticated user).
   - For `source: 'offline'`, `order.customer` links to `Customer._id` (POS CRM record), while `order.cashier` links to `User._id` (staff operator).
   - In 46 of 90 offline orders, `customer` is `null`/`undefined` due to anonymous walk-in counter sales.
2. **`ReturnTransaction.originalBill` Relational Weakness**:
   - `ReturnTransaction.originalBill` stores the `orderNumber` as a plain `String` rather than an `ObjectId` referencing `Order._id`. This prevents Mongoose `.populate()` and native foreign key integrity checks.
3. **Product to Variant Subdocuments**:
   - Variants are embedded subdocuments within `Product.variants`. While this enables atomic single-document updates, parent product aggregation (`stockQuantity`) requires explicit maintenance when updating via `$elemMatch`.

---

## E. Data Validation & Consistency Findings

### 1. Schema Validation vs Controller Validation
- Mongoose schemas enforce types, required attributes, unique constraints, and basic enums (`['online', 'offline']`, `['customer', 'admin', 'pos_manager', 'cashier']`).
- However, numeric fields (`price`, `stockQuantity`, `taxAmount`, `finalAmount`) lack Mongoose `min: 0` constraints at the schema level. While controllers enforce non-negativity in normal flows, a raw database update or uncaught edge case could permit negative stock or pricing.

### 2. Floating-Point Precision
- Prices, subtotals, GST splits, and totals are stored as JavaScript IEEE-754 double-precision floating-point `Number` types.
- The application uses `Math.round(val * 100) / 100` in `calculateOrderTax` to prevent floating-point expansion (e.g., `0.30000000000000004`). In live data, all 100 orders exhibit consistent rounding, but financial standard practice dictates integer paise or `mongoose.Schema.Types.Decimal128`.

---

## F. POS Billing & Financial Integrity Findings

### 1. Sequential Invoice Generation
- Invoices are generated sequentially via `Counter` documents (`id: 'offline_bill'`).
- The sequence currently sits at `93`, with 90 offline orders stored in `orders`.
- The sequence is incremented atomically using `Counter.findOneAndUpdate({ id: 'offline_bill' }, { $inc: { seq: 1 } }, { new: true, upsert: true })`, preventing invoice number collisions.

### 2. Inclusive GST Tax Breakdown
- Saree retail prices in India are conventionally tax-inclusive. Ganesh Sarees implements this in `TaxConfig` (`taxMode: 'inclusive'`).
- The tax algorithm:
  $$\text{Taxable Subtotal} = \frac{\text{Gross Selling Price}}{1 + \frac{\text{GST Rate}}{100}}$$
  $$\text{Tax Amount} = \text{Gross Selling Price} - \text{Taxable Subtotal}$$
- For intra-state sales (Karnataka, code `29`):
  $$\text{CGST} = \frac{\text{Tax Amount}}{2}, \quad \text{SGST} = \frac{\text{Tax Amount}}{2}, \quad \text{IGST} = 0$$
- For inter-state sales:
  $$\text{IGST} = \text{Tax Amount}, \quad \text{CGST} = 0, \quad \text{SGST} = 0$$
- **Live Verification**: Evaluated all 100 orders. Zero mathematical discrepancies discovered between itemized taxes and totals.

### 3. POS Sale Hard Deletion Risk (`server/controllers/posController.js:1311`)
- The endpoint `DELETE /api/pos/sales/:id` performs `Order.findByIdAndDelete(id)`.
- It fails to restore deducted inventory, fails to reverse customer `totalSpent`, fails to log the event in `ActivityLog`, and fails to generate an `InventoryTransaction`.

---

## G. Inventory & Stock Consistency Findings

### 1. Confirmed Inventory Desynchronization on Cancellation
- **Vulnerability File**: `server/controllers/orderController.js:391-400`
- **Root Cause**:
  ```javascript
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
  ```
  `Product.updateOne` increments the variant stock but **omits** `$inc: { stockQuantity: item.quantity }`. Because `updateOne` bypasses Mongoose pre-save hooks, parent `stockQuantity` remains un-incremented.
- **Live Atlas Evidence**:
  - `GS-DES-004` (Paithani Silk): Parent `stockQuantity: 1`, but variant sum is `4` (Desync: -3 units).
  - `GS-BAN-005` (Banarasi Silk): Parent `stockQuantity: 0`, but variant sum is `2` (Desync: -2 units).

### 2. Incomplete Inventory Audit Trail
- While `posController.js` and `inventoryController.js` write to `InventoryTransaction` upon sales and adjustments, `orderController.js` **never imports or writes** to `InventoryTransaction`.
- Online sales, online cancellations, and Razorpay verifications bypass the inventory ledger completely.

---

## H. Returns & Exchanges Findings

1. **Transaction Recording**: 4 return transactions exist in Atlas (`1` pure return, `3` exchanges).
2. **Refund Calculation**:
   - `RET-20260816-000005`: Saree return with ₹3,199 cash refund issued.
   - `EXC-20260820-000006`: Exchange with ₹5,000 refund difference.
3. **Reference Mechanism**: Linked via `originalBill: 'GS-OFF-000006'`. While workable, referencing string order numbers rather than `Order._id` creates potential orphan risks if order numbers are re-keyed or formatted differently.

---

## I. Indexing & Performance Findings

### Detailed Index Audit Across All Collections:

| Collection | Existing Indexes | Missing / Recommended Indexes | Performance Risk |
| :--- | :--- | :--- | :--- |
| `orders` | `_id_`, `orderNumber_1` (unique) | `createdAt: -1`, `source: 1`, `user: 1`, `customer: 1`, `orderStatus: 1` | High (`COLLSCAN` on sales history, POS dashboard, and customer history) |
| `inventorytransactions` | `_id_` ONLY | `product: 1, createdAt: -1`, `variantId: 1` | High (116 records scanned linearly during stock history lookups) |
| `products` | `_id_`, `productId_1`, `sku_1`, `slug_1` | `category: 1, isActive: 1`, `sellingPrice: 1`, `createdAt: -1` | High (`COLLSCAN` on storefront catalog filtering and price sorting) |
| `reviews` | `_id_` ONLY | `product: 1`, `user: 1` | Medium (`COLLSCAN` on product page review loading) |
| `shifts` | `_id_` ONLY | `cashier: 1, status: 1` | Low (shifts currently disabled) |
| `customers` | `_id_`, `phone_1` (unique) | `totalSpent: -1, ordersCount: -1` | Low (lookup uses phone index efficiently) |
| `users` | `_id_`, `email_1`, `phone_1` | None | Optimal |
| `categories` | `_id_`, `name_1`, `slug_1`, `code_1` | None | Optimal |
| `counters` | `_id_`, `id_1` (unique) | None | Optimal |

---

## J. Transaction & Concurrency Findings

1. **Absence of MongoDB Replica Set Transactions**:
   - The application does not use `mongoose.startSession()` or `session.startTransaction()`.
   - Creating a POS bill involves 4 distinct writes:
     1. Decrement product/variant stock (`Product.updateOne`).
     2. Increment counter sequence (`Counter.findOneAndUpdate`).
     3. Create order document (`Order.create`).
     4. Update customer loyalty (`Customer.updateOne`).
     5. Create inventory audit record (`InventoryTransaction.create`).
2. **Fragile In-Memory Compensatory Rollback**:
   - `posController.js` maintains an in-memory array `stockUpdatesTracker` and runs reverse `$inc` operations in a `catch` block if subsequent steps fail.
   - **Risk**: If the server process crashes, runs out of memory, or loses database connectivity mid-flight, the catch block never executes, leaving stock decremented with no order created.
3. **Concurrency Protection**:
   - POS stock deduction uses atomic filter `{ stockQuantity: { $gte: item.quantity } }` and checks `updateResult.modifiedCount === 0` to catch race conditions. This is effective against overselling for individual items.

---

## K. Security Findings

1. **NoSQL Query Injection Defense**:
   - `express-mongo-sanitize` is globally active in `server/app.js:27`, stripping `$` and `.` operators from `req.body`, `req.query`, and `req.params`.
2. **User Password Hash Exposure in Memory**:
   - In `server/models/User.js:16`, `password` lacks `select: false`.
   - In `posController.js:133`, `User.find({ role: 'customer' })` fetches user records without excluding password hashes, loading bcrypt hashes into Node.js application memory.
3. **HTTP Security Headers & Rate Limiting**:
   - Helmet is configured in `server/app.js:17` with HSTS, frameguard, and noSniff.
   - Rate limiting is enforced on `/api` (2000 req/15min) and `/api/auth/login` (30 req/15min).
4. **Database Credentials & Least Privilege**:
   - Database credentials are kept in `server/.env` and never committed to Git.
   - The backend connects using a single database user with readWriteAnyDatabase/dbAdmin privileges.

---

## L. Backup & Recovery Findings

1. **Atlas Automated Backup Dependency**:
   - Free Tier (M0) MongoDB Atlas clusters do **not** provide automated snapshot backups or point-in-time recovery.
   - Shared (M2/M5) and Dedicated (M10+) clusters provide automated daily/continuous snapshots.
2. **Repository Backup Tooling Deficit**:
   - No automated `mongodump` scripts, scheduled backup cron jobs, or S3/cloud export routines exist within the repository.
   - In the event of catastrophic data corruption or human error (such as calling `deletePOSSale`), recovery relies entirely on external Atlas console snapshots.

---

## M. Audit Logging & Traceability Findings

1. **`ActivityLog` Implementation**:
   - `ActivityLog` has 48 records tracking admin actions (logins, order status updates, settings updates).
   - Indexes on `ActivityLog` are well-constructed (`action`, `module`, `entityId`, `user`, `createdAt`).
2. **Gaps in Audit Logging**:
   - Counter POS billing (`generatePOSBill`) does **not** create an `ActivityLog` entry.
   - POS sale deletion (`deletePOSSale`) does **not** create an `ActivityLog` entry.
   - Online orders placed by storefront customers do not write to `ActivityLog`.

---

## N. Issues Found in Source Code

| Finding ID | File Path | Line(s) | Description |
| :--- | :--- | :--- | :--- |
| **FIND-DB-01** | `server/controllers/orderController.js` | 391–394 | Cancellation increments `variants.$.stockQuantity` but omits `Product.stockQuantity`. |
| **FIND-DB-02** | `server/controllers/posController.js` | 1311 | `deletePOSSale` hard-deletes `Order` without restoring inventory, reversing CRM spend, or logging. |
| **FIND-DB-03** | `server/controllers/posController.js` | 208, 545 | Relies on in-memory compensation array instead of MongoDB multi-document transactions. |
| **FIND-DB-04** | `server/controllers/orderController.js` | 188–205 | Online sales and cancellations never write to `InventoryTransaction`. |
| **FIND-DB-05** | `server/models/User.js` | 16 | `password` field lacks `select: false`, causing bcrypt hashes to be loaded into memory. |
| **FIND-DB-06** | `server/models/ReturnTransaction.js` | 27 | `originalBill` references string `orderNumber` instead of `ObjectId` ref to `Order`. |
| **FIND-DB-07** | `server/models/Order.js`, `Product.js` | All | Numeric fields lack schema-level `min: 0` validators. |

---

## O. Issues Confirmed in Live Data

1. **Product Inventory Desynchronization**:
   - Confirmed live on `GS-DES-004` (Paithani Silk): Parent `stockQuantity = 1`, Variant sum $= 4$.
   - Confirmed live on `GS-BAN-005` (Banarasi Silk): Parent `stockQuantity = 0`, Variant sum $= 2$.
2. **Orphaned Database Collections**:
   - `otpchallenges` and `otpratelimits` exist in Atlas with compound indexes but 0 documents and no backend models.
3. **Unlinked Walk-in Orders**:
   - 46 of 90 offline counter orders have `customer: null`/`undefined` because phone numbers were not collected at checkout.
4. **Missing Query Indexes**:
   - Confirmed via `db.collection.indexes()`: `orders` has only `orderNumber_1`; `inventorytransactions` has only `_id_`.

---

## P. Areas That Could Not Be Verified and Why

1. **Atlas Automated Backup Tier & Schedule**:
   - Atlas automated backup schedules and retention policies are managed within the MongoDB Atlas Cloud Console UI. The application database user does not have Atlas administrative API credentials to programmatically query snapshot retention.
2. **Network IP Whitelist Configuration**:
   - Verification of whether Atlas Network Access restricts connections to Render's outbound IPs or is open to `0.0.0.0/0` requires Atlas Cloud Management access.
3. **High-Concurrency Live Race Condition Testing**:
   - Concurrency stress tests with 100+ simultaneous simulated checkouts were skipped because this audit was strictly read-only and prohibited creating dummy transactions or altering live inventory.

---

## Q. Recommended Fixes (Ranked by Severity)

### Finding Summary Table

| Finding ID | Severity | Status | Affected Area | Business Impact |
| :--- | :--- | :--- | :--- | :--- |
| **FIND-DB-01** | **CRITICAL** | Confirmed | `orderController.js:393`, `Product.js` | Inaccurate inventory counts, false "out of stock" storefront notices, inventory drift. |
| **FIND-DB-02** | **CRITICAL** | Confirmed | `posController.js:1311` | Data loss, inventory leakage, inflated customer spend, tax invoice discrepancies. |
| **FIND-DB-03** | **HIGH** | Confirmed | `posController.js`, `orderController.js` | Partial database writes on crash/network failure; orphan records. |
| **FIND-DB-04** | **HIGH** | Confirmed | `Order.js`, `InventoryTransaction.js`, `Product.js` | Degrading query performance (`COLLSCAN`), high CPU utilization as records grow. |
| **FIND-DB-05** | **HIGH** | Confirmed | `orderController.js:188` | Incomplete stock audit ledger; inability to reconcile physical stock with digital ledger. |
| **FIND-DB-06** | **MEDIUM** | Confirmed | `server/models/User.js:16` | Memory exposure of bcrypt password hashes in customer search queries. |
| **FIND-DB-07** | **MEDIUM** | Confirmed | `server/models/ReturnTransaction.js:27` | Weak relational integrity between return vouchers and original sales bills. |
| **FIND-DB-08** | **MEDIUM** | Confirmed | MongoDB Atlas Collections | Schema clutter from orphaned OTP collections. |
| **FIND-DB-09** | **LOW** | Confirmed | `server/models/Product.js`, `Order.js` | Potential negative values if an unchecked update bypasses controller checks. |
| **FIND-DB-10** | **LOW** | Confirmed | `server/models/DailyClosing.js`, `Shift.js` | Legacy models retained after shift closing was disabled. |

---

## R. Suggested Testing Plan for Each Fix

### 1. Plan for FIND-DB-01 (Inventory Cancellation Desync)
- **Remediation**: In `orderController.js:391`, update query:
  ```javascript
  await Product.updateOne(
    { _id: item.product, 'variants._id': item.variantId },
    { 
      $inc: { 
        'variants.$.stockQuantity': item.quantity,
        stockQuantity: item.quantity 
      } 
    }
  );
  ```
- **One-Time Data Alignment Script**: Run a read-and-repair script that recalculates `product.stockQuantity = product.variants.reduce(...)` for all products where variants exist.
- **Safe Test Plan**:
  1. In a staging environment, create a product with 2 variants (stock: 5 each, parent: 10).
  2. Create an order for 2 units of variant 1.
  3. Cancel the order via admin API.
  4. Query database directly: verify variant 1 is 5 AND parent `stockQuantity` is 10.

### 2. Plan for FIND-DB-02 (POS Sale Deletion Hard Delete)
- **Remediation**:
  - Replace `findByIdAndDelete` with soft delete (`isDeleted: true`, `deletedAt: new Date()`).
  - Atomically restore item stock via `$inc`.
  - Atomically decrement customer `totalSpent` and `ordersCount`.
  - Write an `ActivityLog` entry recording who deleted the sale and why.
- **Safe Test Plan**:
  1. Ring up a test bill in POS for a customer with 1 saree.
  2. Call deletion endpoint.
  3. Verify product stock is incremented back by 1.
  4. Verify customer's `totalSpent` is reduced by invoice amount.
  5. Verify `ActivityLog` contains `SALE_DELETED` action.

### 3. Plan for FIND-DB-04 (Database Indexing)
- **Remediation**: Add compound and single indexes in Mongoose schemas:
  - `Order.js`: `OrderSchema.index({ createdAt: -1 }); OrderSchema.index({ source: 1, createdAt: -1 }); OrderSchema.index({ customer: 1 }); OrderSchema.index({ user: 1 });`
  - `InventoryTransaction.js`: `InventoryTransactionSchema.index({ product: 1, createdAt: -1 }); InventoryTransactionSchema.index({ variantId: 1 });`
  - `Product.js`: `ProductSchema.index({ category: 1, isActive: 1 }); ProductSchema.index({ sellingPrice: 1 });`
  - `Review.js`: `ReviewSchema.index({ product: 1 }); ReviewSchema.index({ user: 1 });`
- **Safe Test Plan**:
  1. Deploy index definitions with `{ background: true }`.
  2. Run `explain('executionStats')` on sales history and product queries in MongoDB Compass.
  3. Confirm `stage: 'IXSCAN'` replaces `stage: 'COLLSCAN'`.

### 4. Plan for FIND-DB-05 (Complete Inventory Audit Ledger)
- **Remediation**: Call `InventoryTransaction.create()` inside `orderController.js` when online orders are placed (`type: 'online_sale'`) and when orders are cancelled (`type: 'order_cancellation'`).
- **Safe Test Plan**:
  1. Place an online COD order.
  2. Verify an `InventoryTransaction` record appears with `quantity: -item.quantity` and `type: 'online_sale'`.
  3. Cancel the order.
  4. Verify an `InventoryTransaction` record appears with `quantity: item.quantity` and `type: 'order_cancellation'`.

---
*End of Database Audit Report.*
