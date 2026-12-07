const express = require('express');
const router = express.Router();
const CustomerController = require('../controllers/customerController');
const CashierController = require('../controllers/cashierController');

// Public Tables Overview for Customer Landing Page
router.get('/tables', CashierController.getTablesOverview);

// QR Code and Session
router.get('/session/resolve/:qrToken', CustomerController.resolveSession);

// Menu
router.get('/menu', CustomerController.getMenu);

// Orders
router.post('/orders', CustomerController.submitOrder);
router.get('/sessions/:sessionId/orders', CustomerController.getSessionOrders);
router.put('/orders/:orderId', CustomerController.modifyOrder);
router.post('/orders/:orderId/cancel', CustomerController.cancelOrder);

// Item availability decision
router.post('/orders/:orderId/items/:itemId/decision', CustomerController.handleItemDecision);

module.exports = router;
