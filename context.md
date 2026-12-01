# Ganesh Sarees — Project Context & Working Reference

> **Notice**: This file is the persistent working reference for the Ganesh Sarees project. Consult this file before implementing new features, fixing bugs, or modifying code. Update this file whenever meaningful changes or decisions occur.

---

## A. Project Overview

- **Project Name**: Ganesh Sarees
- **Business Purpose**: A production-grade, full-stack e-commerce and retail counter Point-of-Sale (POS) platform designed for a heritage Indian saree store (Banarasi, Kanjivaram, Chanderi, Paithani, Silk, Cotton, Designer, and Festive sarees).
- **Core Capabilities**:
  - **Customer Storefront**: Responsive catalog browsing, color variant switching, search, category & collection filtering, "Show More Products" pagination, shopping cart, wishlist, customer profile, order history, and Razorpay/COD checkout.
  - **In-Store POS Terminal (GS Counter POS)**: Fast counter checkout with barcode scanning, custom unregistered saree ring-up, customer lookup, GST calculation (CGST/SGST/IGST), receipt printing via jsPDF, returns/exchanges, sales history, and dedicated offline sales analytics dashboard.
  - **Store Admin Portal**: Product & variant management, inventory tracking, banner slide management, category/collection administration, coupon codes, media management, user roles, activity audit logs, and unified sales analytics.
- **Frontend Stack**: React 18, Vite 5, Tailwind CSS 3, React Router v6, Lucide React, Axios, jsbarcode, jspdf.
- **Backend Stack**: Node.js, Express.js 4, Mongoose 8, Helmet 8, express-rate-limit 8, express-mongo-sanitize 2, bcryptjs, jsonwebtoken, Multer, Cloudinary SDK v2, Razorpay SDK v2, Google Generative AI SDK.
- **Database**: MongoDB Atlas cloud cluster (strictly required; local MongoDB fallback disabled).
- **External Services**:
  - **Cloudinary**: Cloud image hosting with structured folder taxonomy (`ganesh-sarees/products/`, `categories/`, `collections/`, `banners/`).
  - **Razorpay**: Online payment gateway with cryptographic HMAC-SHA256 signature verification.
  - **Render**: Cloud hosting for Express backend (`https://ganeshsarees-backend.onrender.com`).
  - **Vercel**: Cloud hosting for React frontend with client-side routing rewrites (`vercel.json`).
  - **Google Gemini API**: Business AI Assistant integrated into Admin and POS headers.

---

## B. Project Architecture

### 1. Directory Structure

```text
ganesh-sarees/
├── client/                     # Frontend React (Vite)
│   ├── public/                 # Static assets (logo.svg, images, placeholders)
│   ├── src/
│   │   ├── components/         # Reusable UI components
│   │   │   ├── admin/          # AdminLayout, Admin sidebar & headers
│   │   │   ├── ai/             # AIAssistantModal
│   │   │   ├── common/         # Loader, ErrorBoundary, ScrollToTop
│   │   │   ├── layout/         # Navbar, Footer (with auto-expand contact)
│   │   │   ├── pos/            # POSLayout (counter sidebar & navigation)
│   │   │   └── product/        # ProductCard, ProductGrid
│   │   ├── context/            # AuthContext, CartContext, WishlistContext, ToastContext, StoreContext
│   │   ├── pages/
│   │   │   ├── admin/          # OfflineBilling, Reports, SalesHistory, Customers, AdminDashboard, AdminProducts, etc.
│   │   │   ├── auth/           # Login, Register
│   │   │   ├── customer/       # Home, Shop, ProductDetail, CartPage, CheckoutPage, OrderConfirmation, WishlistPage, Profile
│   │   │   └── pos/            # POSDashboard (Offline Billing Analytics), POSLogin, POSGstTax
│   │   ├── services/           # api.js (Axios instance with dynamic baseUrl and JWT interceptor)
│   │   ├── utils/              # numberHelper, colorHelper, imageHelper, taxHelper, sareeSpecsHelper
│   │   ├── App.jsx             # Route definitions & ProtectedRoute guards
│   │   ├── index.css           # Tailwind custom classes, fonts, and scrollbars
│   │   └── main.jsx            # Application entry point
│   ├── package.json
│   ├── vite.config.js          # Dev proxy (/api, /uploads) on port 5174
│   └── vercel.json             # SPA rewrites for Vercel
├── server/                     # Backend Node.js / Express
│   ├── config/
│   │   ├── db.js               # MongoDB Atlas connection (strict 10s timeout, no localhost)
│   │   └── cloudinary.js       # Cloudinary SDK configuration
│   ├── controllers/            # Route controllers (posController, productController, orderController, etc.)
│   ├── middleware/
│   │   ├── auth.js             # JWT verification (protect, adminOnly, authorizeRoles)
│   │   └── upload.js           # Multer disk storage for multipart/form-data
│   ├── models/                 # Mongoose schemas (Product, Order, User, Customer, TaxConfig, DailyClosing, etc.)
│   ├── routes/                 # Express API routes (posRoutes, productRoutes, authRoutes, orderRoutes, etc.)
│   ├── seed/                   # Database seeders (seed.js, syncCategories.js, migrateToCloudinary.js)
│   ├── services/               # uploadService, paymentService, skuService, aiAnalyticsService, geminiService
│   ├── utils/                  # colorHelper, variantNormalizer, taxHelper
│   ├── app.js                  # Express app setup, Helmet, rate-limit, mongoSanitize, CORS
│   ├── server.js               # Entry point, connects to Atlas before app.listen()
│   ├── package.json
│   └── .env.example
├── context.md                  # This persistent project context file
└── README.md                   # Quick start and operating manual
```

### 2. Important Entry Points
- **Frontend Entry**: [`client/src/main.jsx`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/client/src/main.jsx) mounts [`client/src/App.jsx`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/client/src/App.jsx).
- **Backend Entry**: [`server/server.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/server/server.js) loads `.env`, initializes [`server/config/db.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/server/config/db.js), and starts [`server/app.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/server/app.js).

### 3. API Service Configuration ([`client/src/services/api.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/client/src/services/api.js))
- **Environment-Aware Base URL**:
  - In Production: Defaults to `https://ganeshsarees-backend.onrender.com/api` if `VITE_API_URL` is omitted.
  - In Development: Defaults to `http://localhost:5000/api`.
  - Strips trailing slashes and guarantees `/api` suffix.
- **Request Interceptor**: Extracts `ganesh_token` from `localStorage` and attaches `Authorization: Bearer <token>`.
- **Response Interceptor**: Logs formatted status, HTTP method, and error messages for browser debugging.

### 4. Authentication & Role-Based Authorization
- **Token Mechanism**: Standard JWT signed with `process.env.JWT_SECRET` (passwords hashed with `bcryptjs` 10 rounds).
- **User Roles** defined in [`server/models/User.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/server/models/User.js):
  - `customer`: Storefront consumer.
  - `cashier`: POS counter terminal access (billing, sales, customer lookup, reports).
  - `pos_manager`: POS supervisor (closing, inventory adjustments, reports, tax config).
  - `admin`: Superuser (full access to store admin, inventory, users, settings, and POS).
- **Guards in App.jsx**:
  - `CustomerProtectedRoute`: Requires authenticated user.
  - `AdminProtectedRoute`: Requires `role === 'admin'`.
  - `POSProtectedRoute`: Requires `['admin', 'pos_manager', 'cashier'].includes(user.role)`.

### 5. Database Models & Schema Relationships
- [`Product.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/server/models/Product.js): Primary saree model with subdocument `variants` (`color`, `colorCode`, `sku`, `stockQuantity`, `price`, `images`). References `Category` and `Collection`. Auto-aggregates total stock.
- [`Order.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/server/models/Order.js): Unified order schema supporting both `source: 'online'` and `source: 'offline'`. Stores item-level GST snapshots, customer reference, cashier reference, payment details, and shipping address.
- [`Customer.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/server/models/Customer.js): Offline counter customer profiles with phone number indexation, total spent, and order count.
- [`TaxConfig.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/server/models/TaxConfig.js): Singleton document storing GSTIN, default tax rates (inclusive pricing), business state, and HSN codes.
- [`Banner.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/server/models/Banner.js), [`Category.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/server/models/Category.js), [`Collection.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/server/models/Collection.js), [`Coupon.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/server/models/Coupon.js), [`ActivityLog.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/server/models/ActivityLog.js).

### 6. Image Storage & Upload Implementation
- Managed through [`server/services/uploadService.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/server/services/uploadService.js).
- Multer temporarily receives files on disk; `uploadImage()` uploads them to Cloudinary under slug-sanitized folders:
  - Products: `ganesh-sarees/products/<SKU>/<SKU>-<color>-cover`
  - Categories: `ganesh-sarees/categories/category-<slug>`
  - Collections: `ganesh-sarees/collections/<slug>-cover`
  - Banners: `ganesh-sarees/banners/homepage-desktop-<id>`
- Local temporary files are automatically deleted (`fs.unlinkSync`) immediately after cloud upload.

### 7. Payment Integration
- Handled in [`server/services/paymentService.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/server/services/paymentService.js).
- Supports **Razorpay** and **COD** (Cash on Delivery) for online sales; **Cash**, **UPI**, **Card**, and **Other** for offline counter sales.
- Razorpay verification uses `crypto.timingSafeEqual` against HMAC-SHA256 signatures. In production, mock payments are strictly forbidden.

### 8. POS Console & Admin Navigation Architecture
- When tapping **POS Console** anywhere in the admin or staff layout, it directly opens the **New Bill** terminal (`/pos/billing`).
- POS Sidebar menu sequence:
  1. **New Bill** (`/pos/billing`)
  2. **Sales History** (`/pos/sales`)
  3. **Dashboard** (`/pos/dashboard`) — Offline sales analytics & charts
  4. **Customers** (`/pos/customers`)
  5. **GST & Tax** (`/pos/gst`)
  6. **Financial Analytics** (`/pos/reports`)
- **Shift Closing System**: Completely disabled and removed. Cashiers can ring up bills immediately without entering opening cash floats or closing registers.

---

## C. Environment and Deployment

### 1. Environment Variables Overview (No Secrets)

| Variable Name | Context | Purpose |
| :--- | :--- | :--- |
| `PORT` | Server | HTTP port for Express server (default `5000`) |
| `MONGO_URI` | Server | MongoDB Atlas cloud connection URI string (Required) |
| `JWT_SECRET` | Server | Secret key used to sign and verify authentication JWTs |
| `FRONTEND_URL` / `CLIENT_URL` | Server | Allowed CORS origins for frontend web application |
| `SERVER_URL` | Server | Canonical server base URL |
| `RAZORPAY_KEY_ID` | Server / Client | Razorpay public key ID for checkout initialization |
| `RAZORPAY_KEY_SECRET` | Server | Razorpay private secret key for HMAC signature verification |
| `CLOUDINARY_CLOUD_NAME` | Server | Cloudinary tenant account name |
| `CLOUDINARY_API_KEY` | Server | Cloudinary API access key |
| `CLOUDINARY_API_SECRET` | Server | Cloudinary API secret token |
| `ADMIN_REGISTER_KEY` | Server | Passphrase required to register an admin user via `/register` |
| `VITE_API_URL` | Client | Full API base URL (e.g. `https://ganeshsarees-backend.onrender.com/api`) |

> **Security Rule**: Never write actual credential values, passwords, connection strings, or private keys into `context.md` or git commits.

### 2. Hosting & Deployment Topology
- **Frontend Hosting**: Vercel (Production URL: `https://ganesh-sarees.vercel.app` or custom domain). Uses `vercel.json` rewrites for SPA routing.
- **Backend Hosting**: Render Web Service (Production URL: `https://ganeshsarees-backend.onrender.com`).
- **Health Check / Keep-Alive**: Background ping to `/health` and `/api/health` keeps the free-tier Render container active. Client also performs a silent wake-up ping on initial mount in [`App.jsx`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/client/src/App.jsx#L104).
- **CORS Protection**: Hardened in [`server/app.js`](file:///C:/Users/rloka/.gemini/antigravity/scratch/ganesh-sarees/server/app.js). Explicitly permits `localhost:5173`, `localhost:5174`, configured frontend URLs, and verified regex matching `https://(ganesh-sarees|ganeshsarees)*.vercel.app`.

### 3. Local Development Commands
```bash
# Start Backend (from /server)
npm start          # Runs node server.js on port 5000
npm run dev        # Runs nodemon server.js

# Start Frontend (from /client)
npm run dev        # Runs vite on port 5174 (proxies /api to :5000)
npm run build      # Runs vite build for production verification
```

---

## D. Current Git State

- **Current Active Branch**: `main`
- **Branch Tracking**: Up-to-date with `origin/main` (`https://github.com/rl1607/GaneshSarees.git`).
- **Branches Present**:
  - `main`: Authoritative production branch. Contains all latest verified features up to commit `5d8ed6e`.
  - `testing`: Staging/test branch (currently at `ae4501d`). `main` is ahead of `testing` by 4 commits.
- **Working Tree State**: Clean (`nothing to commit, working tree clean`).
- **Latest Verified Commits**:
  - `5d8ed6e` (2026-10-16): pos dashboard (offline analytics, shift closing removal, /pos redirect to /pos/billing).
  - `6a8ea51` (2026-10-15): security checks (Helmet, express-rate-limit, express-mongo-sanitize, CORS lockdown).
  - `e2d7052` (2026-10-12): loading msg edit ("ur collection is being ready 🥻").
  - `f838bce` (2026-10-12): remove duplicate images (distinct verified saree images across demo products).
  - `ae4501d` (2026-10-10): footer store details (auto-opening contact store accordion, promo text, Instagram account link).

---

## E. Completed Features (Verified Checklist)

| Feature | Primary Files | Summary | Verification | Status |
| :--- | :--- | :--- | :--- | :--- |
| **POS Console Direct Open** | `App.jsx`, `AdminLayout.jsx`, `POSLayout.jsx` | Tapping "POS Console" or `/pos` redirects directly to New Bill (`/pos/billing`). | Tested & Verified | Deployed / `main` |
| **Shift Closing Removal** | `OfflineBilling.jsx`, `POSLayout.jsx`, `posController.js`, `App.jsx` | Removed shift register modal, opening cash gate, and shift badge from POS. Decoupled order generation from shifts. | Tested & Verified (`vite build` 0 errors) | Deployed / `main` |
| **Offline Billing Dashboard** | `POSDashboard.jsx`, `POSLayout.jsx`, `App.jsx` | Added dedicated Dashboard below Sales History with SVG Bar Chart, Donut Payment chart, Top Sarees, and KPI cards. | Tested & Verified (`vite build` 0 errors) | Deployed / `main` |
| **Security Hardening** | `server/app.js`, `server/middleware/auth.js` | Added Helmet, express-rate-limit on auth/api/coupons, express-mongo-sanitize against NoSQL injection, and strict CORS. | Tested & Verified | Deployed / `main` |
| **Catalog Image Uniqueness** | `server/seed/`, `scratch/` | Audited and replaced duplicate saree images with unique, high-quality Banarasi, Kanjivaram, and Silk saree assets. | Tested & Verified | Deployed / `main` |
| **Storefront Brand Loading** | `client/src/components/common/Loader.jsx` | Replaced legacy waking messages with "ur collection is being ready 🥻". | Tested & Verified | Deployed / `main` |
| **Footer Contact Accordion & Social** | `client/src/components/layout/Footer.jsx` | Mobile footer auto-expands & highlights Contact Store upon reaching bottom. Updated description & linked verified Instagram URL. | Tested & Verified | Deployed / `main` |
| **Manual "Show More Products"** | `client/src/pages/customer/Home.jsx`, `server/controllers/productController.js` | Removed automatic infinite scroll on homepage. Replaced with responsive "Show More Products" button. | Tested & Verified | Deployed / `main` |
| **Backend Health Check** | `server/app.js`, `server/routes/` | Added lightweight `/health` & `/api/health` endpoints returning `{ status: 'ok' }` for uptime monitoring. | Tested & Verified | Deployed / `main` |
| **POS Barcode & Quick Add Saree** | `OfflineBilling.jsx`, `posController.js` | Barcode scanning via scanner guns, quick add unregistered saree without pre-existing inventory, and jsPDF receipt print. | Tested & Verified | Deployed / `main` |
| **GST Tax Management & Invoicing** | `POSGstTax.jsx`, `TaxConfig.js`, `posController.js` | Item-level tax breakdown, CGST/SGST/IGST intra-state vs inter-state determination, GST reports export. | Tested & Verified | Deployed / `main` |
| **POS Simplified Saree Exchange & Bill Print** | `SalesHistory.jsx`, `ReceiptPrint.jsx`, `posController.js` | Saree name-first live search with multi-word matching, detailed thumbnail/variant/stock/price cards, editable "Replacement Saree Amount (₹)" with catalog reset, net difference calculator (+ pay / - refund / ₹0 swap), atomic inventory updates (+returned / -replacement), and auto-triggered official Exchange Receipt print dialog with reprint support. | Tested & Verified (`vite build` 0 errors) | In Progress / `main` |
| **Centralized Bill & Reference Sequences** | `billSequenceService.js`, `orderController.js`, `posController.js`, `ReceiptPrint.jsx` | Centralized atomic reference generation service: Offline POS (`GS-POS-YYYYMMDD-000001`), Online Orders (`GS-ONL-YYYYMMDD-000001`), Exchanges (`GS-EXC-YYYYMMDD-000001`), Returns (`GS-RET-YYYYMMDD-000001`). Atomic MongoDB counters with daily resets, collision prevention, and backwards compatibility for historical bills. | Tested & Verified (100% pass across formats, daily resets, and 25-thread concurrency test) | Deployed / `main` |
| **POS Customer Navigation & Amount Input Refinements** | `OfflineBilling.jsx`, `index.css` | 1) Enter key on Customer Name auto-focuses Phone Number via `customerPhoneInputRef` with `e.preventDefault()`. 2) Removed Email input from POS billing card for a clean 2-column Customer Name & Phone layout while maintaining backend optional email compatibility. 3) Applied scoped `.no-spinners` CSS to monetary inputs (`manualAmount`, flat discount, percentage discount, `cashReceived`), hiding native increment/decrement arrows without affecting quantity buttons or cash chips. | Tested & Verified (`vite build` 0 errors) | Deployed / `main` |
| **POS Quick Billing Product Names & Dropdown Refactor** | `OfflineBilling.jsx`, `posController.js`, `ReceiptPrint.jsx` | 1) Streamlined quick billing into a single flat dropdown with zero category headings: Saree (default), Banarasi Saree, Chiffon Saree, Cotton Saree, Designer Saree, Georgette Saree, Kanjivaram Saree, Linen Saree, Mysore Silk Saree, Organza Saree, Paithani Saree, Printed Saree, Silk Saree, Bridal Saree, Embroidered Saree, Petticoat, Blouse, Blouse Piece, Other. 2) "Saree" is selected by default on load, new bill, and reset. 3) Renamed "Other Saree" to "Other" supporting any custom product name (Lehenga, Kids Dress, Pattu Pavadai, Fancy Blouse) with validation rejecting empty names. 4) Underlying name generation in `posController.js` and `OfflineBilling.jsx` preserves exact names without appending "Saree" (Lehenga → Lehenga, Petticoat → Petticoat, Blouse → Blouse, Blouse Piece → Blouse Piece). | Tested & Verified (`scratch/test_quick_billing_dropdown.cjs` 25/25 passed, `vite build` 0 errors) | In Progress / `main` |

---

| **Application-Wide Date Standardization** | `dateHelper.js`, `ReceiptPrint.jsx`, `SalesHistory.jsx`, `DailyClosing.jsx`, `AdminProducts.jsx`, `AdminActivityLogs.jsx`, `AdminSalesAnalytics.jsx`, `AdminDashboard.jsx`, `AdminCoupons.jsx`, `AdminMedia.jsx`, `Customers.jsx`, `AdminInventoryHistory.jsx`, `CustomerOrders.jsx`, `OrderConfirmation.jsx`, `ProductDetail.jsx`, `POSDashboard.jsx`, `POSGstTax.jsx`, `geminiService.js` | Standardized date display across all counter POS receipts, sales and billing history, return/exchange tables, daily closing cash audit exports, inventory history, customer orders, review dates, and admin dashboards to strict `DD-MM-YYYY` (date) and `DD-MM-YYYY, hh:mm A` (date + time). Avoids UTC off-by-one errors for date strings while preserving native `YYYY-MM-DD` for `<input type="date" />` controls and BSON Date types in database. | Tested & Verified (`scratch/test_date_format.mjs` 25/25 passed, `vite build` 0 errors in 26.31s) | Deployed / `main` |
| **POS Receipt Final Print Format Updates** | `client/src/components/pos/ReceiptPrint.jsx` | 1) Tagline updated to "Traditional Elegance for Every Occasion" below store name in both retail invoices and return vouchers. 2) Receipt heading changed to "TAX INVOICE" without decorative stars or "RETAIL CASH MEMO". 3) Removed separate bottom Payment Mode / Payment Status block without leftover white space (payment method remains preserved in header metadata and DB records). 4) Policy updated: 7-day exchange and fall/pico conditions preserved, non-refundable discount rule replaced with "Returns are accepted only for products found to be damaged at the time of purchase." 5) Thank-you message updated to "✨ Thank you for shopping with Shree Ganesh Saree Centre ✨". 6) Website address ("www.ganeshsarees.com") and "Please Visit Again" completely removed from footer. Barcode and bill number intact. | Tested & Verified (`scratch/test_receipt_print.mjs` 18/18 passed, `vite build` 0 errors in 10.96s) | Deployed / `main` |
| **POS 80mm Thermal Receipt Print Fix** | `client/src/components/pos/ReceiptPrint.jsx`, `client/src/index.css` | 1) Fixed blank print preview bug caused by `no-print` class erroneously placed on root modal container of `ReceiptPrint.jsx`. 2) Replaced root classes with `print:static print:bg-white print:p-0 print:overflow-visible` and inner card with `print:shadow-none print:border-none print:p-0 print:w-full print:max-w-none`. 3) Implemented dedicated `trigger80mmPrint` engine rendering an isolated 80mm print iframe formatted strictly with `@page { size: 80mm auto; margin: 0; }` and `width: 76mm` printable content width. 4) Applied high-contrast pure black styling and dashed lines for thermal receipt printers (e.g. `POS80`). | Tested & Verified (`scratch/test_80mm_print.mjs` 12/12 passed, `scratch/test_receipt_print.mjs` 18/18 passed, `vite build` 0 errors in 32.04s) | Deployed / `main` |
| **POS Saree Exchange Form Item Dropdown & Amount Entry Alignment** | `SalesHistory.jsx`, `posController.js`, `ReturnTransaction.js` | 1) Replaced legacy catalog name-search input with side-by-side Item dropdown and Amount entry fields identical to POS New Bill screen. 2) Uses `POS_ITEM_OPTIONS` (Saree, Banarasi Saree, Chiffon Saree, Cotton Saree, Designer Saree, Georgette Saree, Kanjivaram Saree, Linen Saree, Mysore Silk Saree, Organza Saree, Paithani Saree, Printed Saree, Silk Saree, Bridal Saree, Embroidered Saree, Petticoat, Blouse, Blouse Piece, Other). 3) Supports custom product names with validation when 'Other' is selected. 4) Preserves entered price without overriding when dropdown changes. 5) Calculates exchange difference for higher-priced, lower-priced (refund), and equal-value (even swap) exchanges. 6) Removed optional notes section and removed input scrollers from return quantity (`.no-spinners`). 7) Made `product` optional (`required: false`) in `ReturnTransaction` schema to allow quick/manual exchange items without pre-existing catalog SKU while preserving stock decrement for catalog products. | Tested & Verified (`scratch/test_exchange_form.cjs` 42/42 passed, `vite build` 0 errors in 17.98s) | Deployed / `main` |

---

## F. Current Work in Progress

- **Active Task**: Ganesh Sarees POS — Clean Receipt Printing, Font Weight Normalization, 5mm Margin Shift & Visibility Enhancement.
- **Execution Date**: October 28, 2026.
- **Root Cause & Technical Analysis**:
  1. **Thick Dotted Borders**: Sections used `border-dashed border-gray-400` and `1px dotted` in CSS. On 203 DPI thermal print heads, continuous dot-matrix heating produced heavy, blotchy black lines and cluttered decorative boxes.
  2. **Overly Bold / Faint Light Typography**: Thin fonts with light gray classes (`text-gray-500`, `text-gray-600`) caused the thermal printer driver to dither halftone dots, making text look faint and washed out in between. Conversely, heavy 800/900 black weights caused ink bleeding.
  3. **Left Edge Hugging / Clipping**: Setting `margin: 0 auto` in Chromium iframe print caused the printable element to align to x = 0 (0mm left margin), touching the edge while leaving ~10mm gap on the right.
- **Implemented Fixes**:
  1. **Strict Two-Column Metadata Layout (Non-Stacking Side-by-Side)**:
     - Directly below the `TAX INVOICE` heading, enforced a strict, clean **two-column layout**:
       - **Left column (`receipt-metadata-col-left`, 55% width)**: Bill No, Date. ("Billed By" and "Channel" removed per user request for a cleaner, compact metadata header).
       - **Right column (`receipt-metadata-col-right`, 45% width)**: Customer, Phone, Email, Payment, Status (right-aligned).
     - **Root Cause of Vertical Stacking**: Tailwind's `sm:grid-cols-2` only triggers at `>= 640px`. Since an 80mm thermal receipt has a viewport width of ~302px (72-80mm), Tailwind treated it as mobile and forced `grid-cols-1`, stacking customer and payment details underneath bill details and making the receipt excessively tall.
     - Replaced screen-dependent classes with explicit flexbox `.receipt-metadata-two-col` with `flex-direction: row !important;` and fixed 55%/45% flex basis across both on-screen previews and print styles.
     - Added `word-break: break-word !important;` and `overflow-wrap: break-word !important;` with `min-width: 0 !important;` to ensure long customer names and bill numbers wrap cleanly without overflowing or clipping.
     - Applied two-column alignment to Return and Exchange receipts (Receipt No, Original Bill, Date, Cashier on left; Customer, Phone, Type, Status on right).
  2. **Thermal Barcode Clean Printing Fix (No Solid Black Line)**:
     - **Root Cause of Solid Black Barcode Box**:
       1. In `Barcode.jsx`, `background` defaulted to `'transparent'`. In JsBarcode (`svg.js`), any truthy string triggers `this.drawRect(0, 0, width, maxHeight, this.svg).setAttribute("fill", this.options.background)`. This creates a full-size `<rect>` directly under `<svg>`.
       2. The print CSS previously contained `svg rect, svg g { fill: #000000 !important; }`. This rule matched that full-size background `<rect>` and overrode its fill to solid black `#000000 !important;`, blacking out the entire barcode into a solid black rectangle.
     - **Solution**:
       1. In `Barcode.jsx`, changed default `background` to `''` and sanitized `background: background === 'transparent' ? '' : (background || '')`. When `background` is empty, JsBarcode never creates a background `<rect>`.
       2. Explicitly passed `background=""` and `lineColor="#000000"` in `ReceiptPrint.jsx`.
       3. Scoped the CSS rules in both `trigger80mmPrint` and `index.css`:
          - `svg > rect { display: none !important; fill: none !important; }` suppresses any full-width background rect from ever rendering.
          - `svg g rect { fill: #000000 !important; }` targets strictly the barcode stripes nested inside `<g>`.
          - Transparent background ensures white paper shows between bars, creating a scannable, sharp barcode.
  3. **Exact 5mm Left Shift (Centered Print on POS80 Roll)**:
     - **Root Cause of Right Bias**:
       - The POS80 printer mechanism has a built-in physical hardware margin of ~3.5mm on the left.
       - The previous CSS set `padding-left: 5mm !important;`. This resulted in a total left offset of ~8.5–9mm, pushing the right side of the receipt (`₹1,700`, `Status: Paid`, `Walk-in Customer`) right against the physical right edge of the paper.
     - **Solution**:
       - Changed `padding-left` from `5mm` to `0mm !important;` in both `trigger80mmPrint` iframe CSS and `client/src/index.css`. This shifts the entire print by exactly 5mm towards the left side.
       - Set `padding-right: 8mm !important;` with `width: 80mm !important; box-sizing: border-box !important;`. Usable content width is strictly 72mm ($80 - 0 - 8 = 72\text{mm}$), matching the standard POS80 576-dot print head.
       - On physical paper, hardware margin (~3.5mm) + content (72mm) leaves ~4.5mm on the right, perfectly balancing the receipt across the 80mm paper roll without right-side clipping.
  4. **Normal Plain Segoe UI Typography (Non-Thick Clear Print)**:
     - Applied Microsoft Segoe UI (`font-family: 'Segoe UI', Arial, sans-serif !important;`) across all receipt elements.
     - Set base text weight to normal plain `400` (`font-weight: 400 !important;`), preventing thermal pin heat bleeding and thick/muddy letters on 203 DPI print heads.
     - Capped bold weights to `600` (semibold) for headings and key values, and `700` only for Grand Total and Store Name.
     - Converted address, contact info, bill metadata labels, item descriptions, rates, quantities, and policy text to normal plain font (`400`).
     - Enforced pitch-black `#000000 !important;` and `-webkit-text-fill-color: #000000 !important;` across all elements to completely eliminate faint thermal dithering while keeping lines delicate and sharp.
  5. **Compact, Balanced Vertical Spacing & Anti-Wrapping**:
     - Tightened `line-height` from 1.45 to `1.25` for a crisp, compact receipt footprint that avoids wasting thermal paper.
     - Reduced table row vertical padding from 4px to `2.5px 0 !important;`.
     - Tightened hairline solid dividers to 1px with `3px` padding and margins.
     - Adjusted thank-you footer size (`9px`) so greeting fits onto a single centered line without breaking.
  6. **Suppression of "Color: Standard" in Item Descriptions**:
     - Filtered out default and generic color labels (`standard`, `default`, `regular`, `n/a`, `none`) in both sale and return receipts.
     - When a saree is rung up without a custom color variant, the generic `Color: Standard` line below the saree type is completely omitted, leaving a clean single-line item description without unnecessary clutter. Genuine distinct saree colors (e.g., Maroon, Peacock Blue) are preserved when applicable.
  7. **Strict Layout Order & Business Branding**:
     - 1. Store name: `SHREE GANESH SAREE CENTRE`.
     - 2. Tagline: `Traditional Elegance for Every Occasion`.
     - 3. Address, Phone, GSTIN.
     - 4. `TAX INVOICE` heading.
     - 5. Bill number, date/time, customer details, payment, status (clean 2 columns; "Billed By" & "Channel" removed).
     - 6. Item description, quantity, rate, amount (strictly constrained to 70mm usable width: 46%, 12%, 21%, 21%).
     - 7. Subtotal and discounts.
     - 8. Taxable base value, CGST, SGST, Total GST (unboxed clean inline layout).
     - 9. Grand Total (prominent double solid border).
     - 10. Exchange & Return Policy (7-day exchange, Fall/Pico, damage-only returns).
     - 11. Barcode and bill number (`max-width: 60mm` centered, pure solid black).
     - 12. Thank-you greeting: `✨ Thank you for shopping with Shree Ganesh Saree Centre ✨`.
  8. **Direct Auto-Print on "Generate Bill & Print"**:
     - Connected `autoPrint={true}` prop to `<ReceiptPrint />` in `OfflineBilling.jsx`.
     - When cashier clicks **"GENERATE BILL & PRINT"**, as soon as the bill is successfully created in backend, `ReceiptPrint` automatically invokes `trigger80mmPrint` to directly trigger the browser print dialog to the POS80 printer without requiring a second manual click on "Print Receipt".
- **Verification Status**:
  - Automated test suite `scratch/test_autoprint_billing.mjs`: All 3 test cases passed.
  - Automated test suite `scratch/test_80mm_thermal_robustness.mjs`: All 48 test cases passed (100% pass for two-column flexbox metadata, barcode rendering, 5mm left shift, Segoe UI typography, and solid dividers).
  - Automated test suite `scratch/test_barcode_fix.mjs`: All 5 test cases passed (0 background rects, pure black fill on stripe rects).
  - Automated test suite `scratch/test_item_color_removal.mjs`: All 15 test cases passed (100% pass for suppressing "Standard", "standard", "default", and null, while preserving real colors).
  - Automated test suite `scratch/test_receipt_print.mjs`: All 18 test cases passed.
  - Automated test suite `scratch/test_80mm_print.mjs`: All 15 test cases passed.
  - Client production build: `npm run build` completed with 0 errors in 17.62s.

### POS Bill Number Format (YYMMDD-XXXXX) & Single Continuous Counter
- **Objective**: Transition offline POS billing from date-resetting sequence (`GS-POS-YYYYMMDD-000001`) to a single, continuous, permanent counter document (`id: "pos_bill"`) and updated format `YYMMDD-XXXXX` (e.g. `261029-00007`).
- **Key Changes Implemented**:
  1. **New POS Bill Number Format (`YYMMDD-XXXXX`)**:
     - `YY` = 2-digit year (e.g. `26` for 2026 in IST / Asia/Kolkata).
     - `MM` = 2-digit month (`10`).
     - `DD` = 2-digit day (`29`).
     - `XXXXX` = 5-digit, zero-padded, continuously increasing sequence (`00001` to `99999`).
     - Date changes daily, but the counter never resets.
     - Built-in overflow safeguard: Throws explicit error before exceeding 99999.
  2. **Single Continuous MongoDB Counter (`id: "pos_bill"`)**:
     - Replaced date-specific counter keys (`pos_bill_YYYYMMDD`) with a single permanent document: `{ id: "pos_bill", seq: <Number> }`.
     - Uses atomic `findOneAndUpdate` with `$inc: { seq: 1 }` and `upsert: true` on MongoDB Atlas.
     - Zero date-specific POS counter documents are created going forward.
     - Non-POS transaction counters (`GS-ONL-*`, `GS-EXC-*`, `GS-RET-*`) remain strictly untouched and preserved.
  3. **Safe Idempotent Migration (`server/scripts/migrate_pos_counter.js`)**:
     - Audited all existing date-specific counters (`pos_bill_20261019`: 0, `pos_bill_20261020`: 1, `pos_bill_20261028`: 6, `pos_bill_20261029`: 3, legacy `offline_bill`: 5) and sales records.
     - Determined highest previously issued sequence = 6.
     - Safely initialized permanent `pos_bill` counter to baseline `seq = 6`, guaranteeing no previous sequence is reused. Next issued bill is sequence `00007`.
     - Preserved all historical counter documents without deletion for audit safety.
  4. **Updated All POS References & Lookups**:
     - `server/services/billSequenceService.js`: Updated `generatePOSBillNumber` with continuous `pos_bill` atomic counter, `getYYMMDDString`, and overflow guard.
     - `server/controllers/posController.js`: Updated comments and verified bill lookup/return compatibility.
     - `client/src/components/pos/ReceiptPrint.jsx`: Updated fallback and `isOnline` heuristic to recognize 5-digit sequence format.
     - `client/src/pages/admin/SalesHistory.jsx`: Updated `isOnline` heuristic to recognize 5-digit sequence format.
     - `client/src/pages/admin/AdminSalesAnalytics.jsx`: Updated `isOnline` heuristic to recognize 5-digit sequence format.
     - Maintained full backwards compatibility for historical bills (`GS-POS-*`, `GS-OFF-*`) across search, print, Excel export, and returns/exchanges.
- **Verification Status**:
  - Automated test suite `scratch/test_single_continuous_pos_counter.js`: All 15 test cases passed (100% pass across same-day sequence, continuous sequence across date change, concurrency test with 20 simultaneous requests, zero new date-specific counters, non-POS counter isolation, 99999 limit guard, and regex search).
  - All regression test suites passed (Barcode fix 5/5, 80mm print 15/15, Color suppression 15/15, Receipt print 18/18, Auto-print 3/3, Thermal robustness 48/48).
  - Client production build: `npm run build` completed with 0 errors.

---

## G. Pending Tasks & Known Issues

1. **[Pending Approval] Remediation of FIND-DB-01 (Inventory Desync on Cancellation)**: Fix `orderController.js:393` to increment parent `stockQuantity` and run one-time data alignment script for variant products.
2. **[Pending Approval] Remediation of FIND-DB-02 (POS Sale Deletion Hard Delete)**: Replace `findByIdAndDelete` in `posController.js:1311` with soft delete, atomic inventory restoration, and customer spend reversal.
3. **[Pending Approval] Remediation of FIND-DB-04 (Database Query Indexes)**: Add background indexes to `orders`, `inventorytransactions`, `products`, and `reviews`.
4. **[Pending Approval] Remediation of FIND-DB-05 (Inventory Audit Ledger)**: Hook `InventoryTransaction` creation into online order and cancellation flows.
5. **[Pending] Staging Branch Sync**: Merge latest `main` commits into `testing` branch when user requests.
6. **[Pending] Bundle Size Optimization**: Lazy-load Admin and POS routes via `React.lazy()` if storefront bundle speed needs improvement.
7. **[Pending] Orphaned & Legacy Collections**: Clean up unused `otpchallenges`, `otpratelimits`, and legacy `shifts`/`dailyclosings` schemas when approved.
8. **[Verified] MongoDB Atlas Connection**: Strictly enforced in `server/config/db.js` with 10s cluster timeout.
9. **[Verified] Production API URL Resolution**: Guaranteed via `services/api.js` fallback to Render backend.

---

## H. Important Technical Decisions

1. **Authoritative Database**: MongoDB Atlas cloud cluster is strictly authoritative. Localhost MongoDB fallback is explicitly rejected at startup to prevent split-brain inventory data.
2. **Environment Separation**:
   - `client/.env.production` defines the live Render backend.
   - `server/.env` contains production keys for MongoDB Atlas, Cloudinary, and Razorpay.
   - Mock payment verification is strictly rejected when `NODE_ENV === 'production'`.
3. **POS Decoupling from Shift Registers**: Cash registers in physical retail counters must not block sales due to forgotten shift activations. Shift closing has been removed from POS workflow; counter bills are generated immediately.
4. **Inclusive GST Pricing**: Saree selling prices are inclusive of GST. Centralized tax calculations in `calculateOrderTax()` compute taxable values and CGST/SGST/IGST splits without altering the shelf price.
5. **Image Taxonomy**: All media is uploaded directly to Cloudinary under slug-based paths (`ganesh-sarees/products/<SKU>/...`). Local storage serves only as temporary upload buffer before being unlinked.
6. **Homepage Product Loading**: Controlled via manual "Show More Products" button to provide optimal mobile UX and prevent runaway DOM expansion.

---

## I. Safety Rules and Development Constraints

1. **Preserve existing functionality** unless explicitly requested to change it.
2. **Inspect the relevant existing implementation** before modifying it.
3. **Make the smallest appropriate changes** instead of unnecessarily rewriting the architecture.
4. **Do not expose or commit secrets**, credentials, API keys, or database URIs.
5. **Do not accidentally connect test operations to the production database** when destructive operations are involved.
6. **Do not delete real customer, order, inventory, or sales data**.
7. **Preserve admin and POS authorization boundaries** (`admin`, `pos_manager`, `cashier`, `customer`).
8. **Do not deploy untested changes automatically**.
9. **Do not merge testing changes into main** without explicit approval from the user.
10. **Do not overwrite unrelated uncommitted work**.
11. **Verify changes with appropriate tests** or builds (`npm run build`).
12. **Update this `context.md` file after every meaningful change**.

---

## J. Next Steps

1. Await next user instruction (e.g. testing, new feature development, or optimization).
2. For every future task, execute the **Mandatory 7-Step Workflow**:
   - **Step 1**: Read `context.md`.
   - **Step 2**: Verify current code and Git state.
   - **Step 3**: Understand requirements against existing architecture.
   - **Step 4**: Implement minimal, high-precision changes.
   - **Step 5**: Test and verify (`npm run build` or targeted test).
   - **Step 6**: Update `context.md` (record changes, tests, and new status).
   - **Step 7**: Summarize results and confirm context update.
