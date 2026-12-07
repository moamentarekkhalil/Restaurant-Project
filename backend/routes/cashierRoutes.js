const express = require('express');
const router = express.Router();
const CashierController = require('../controllers/cashierController');
const AdminAuthController = require('../controllers/adminAuthController');
const { requireRoleAuth } = require('../middleware/adminAuth');

// Public Cashier Authentication & Request routes
router.post('/auth/login', AdminAuthController.cashierLogin);
router.post('/auth/request-access', AdminAuthController.cashierRequestAccess);
router.get('/auth/request-status', AdminAuthController.cashierCheckStatus);

// Protected Cashier routes (CASHIER only)
router.use(requireRoleAuth(['CASHIER']));

router.get('/auth/me', AdminAuthController.getMe);

// Tables main overview
router.get('/tables', CashierController.getTablesOverview);

// Session details & invoice
router.get('/sessions/:sessionId', CashierController.getSessionDetails);

// Confirm payment & complete session
router.post('/sessions/:sessionId/pay', CashierController.confirmPayment);

module.exports = router;
