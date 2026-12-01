const express = require('express');
const router = express.Router();
const {
  lookupProduct,
  lookupCustomer,
  generatePOSBill,
  processPOSReturn,
  getReturnTransactions,
  getSalesHistory,
  getCustomersList,
  getPOSReports,
  createDailyClosing,
  getDailyClosings,
  deletePOSSale,
  getActiveShift,
  startShift,
  closeShift,
  getShiftHistory,
  getTaxConfig,
  updateTaxConfig,
  getGSTReports
} = require('../controllers/posController');
const { protect, authorizeRoles } = require('../middleware/auth');

// All POS routes require basic login protection
router.use(protect);

// Product & Customer Lookups (Cashier, POS Manager, Admin)
router.get('/lookup', authorizeRoles('admin', 'pos_manager', 'cashier'), lookupProduct);
router.get('/customer', authorizeRoles('admin', 'pos_manager', 'cashier'), lookupCustomer);
router.get('/customers', authorizeRoles('admin', 'pos_manager', 'cashier'), getCustomersList);

// Billing & Return Controls (Cashier, POS Manager, Admin)
router.post('/bill', authorizeRoles('admin', 'pos_manager', 'cashier'), generatePOSBill);
router.post('/return', authorizeRoles('admin', 'pos_manager', 'cashier'), processPOSReturn);
router.get('/returns', authorizeRoles('admin', 'pos_manager', 'cashier'), getReturnTransactions);
router.get('/sales', authorizeRoles('admin', 'pos_manager', 'cashier'), getSalesHistory);

// Tax & GST Configuration & Reporting (Cashier, POS Manager, Admin)
router.get('/tax-config', authorizeRoles('admin', 'pos_manager', 'cashier'), getTaxConfig);
router.put('/tax-config', authorizeRoles('admin', 'pos_manager'), updateTaxConfig);
router.get('/gst-reports', authorizeRoles('admin', 'pos_manager', 'cashier'), getGSTReports);

// Delete POS Sale (Admin Only)
router.delete('/sales/:id', authorizeRoles('admin'), deletePOSSale);

// POS Financial Reports & Analytics (Cashier, POS Manager, Admin)
router.get('/reports', authorizeRoles('admin', 'pos_manager', 'cashier'), getPOSReports);
router.route('/closing')
  .post(authorizeRoles('admin', 'pos_manager'), createDailyClosing)
  .get(authorizeRoles('admin', 'pos_manager'), getDailyClosings);

// Cashier Shift management endpoints (Cashier, POS Manager, Admin)
router.get('/shift/active', authorizeRoles('admin', 'pos_manager', 'cashier'), getActiveShift);
router.post('/shift/start', authorizeRoles('admin', 'pos_manager', 'cashier'), startShift);
router.post('/shift/close', authorizeRoles('admin', 'pos_manager', 'cashier'), closeShift);
router.get('/shift/history', authorizeRoles('admin', 'pos_manager'), getShiftHistory);

module.exports = router;
