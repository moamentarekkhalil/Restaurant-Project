const express = require('express');
const router = express.Router();
const KitchenController = require('../controllers/kitchenController');
const AdminAuthController = require('../controllers/adminAuthController');
const { requireRoleAuth } = require('../middleware/adminAuth');

// Public Kitchen Chef Authentication & Request routes
router.post('/auth/login', AdminAuthController.kitchenLogin);
router.post('/auth/request-access', AdminAuthController.kitchenRequestAccess);
router.get('/auth/request-status', AdminAuthController.kitchenCheckStatus);

// Protected Kitchen routes (CHEF only)
router.use(requireRoleAuth(['CHEF']));

router.get('/auth/me', AdminAuthController.getMe);

// Kitchen active orders
router.get('/orders/active', KitchenController.getActiveOrders);

// Order status transitions
router.post('/orders/:orderId/accept', KitchenController.acceptOrder);
router.post('/orders/:orderId/start', KitchenController.startOrder);
router.post('/orders/:orderId/ready', KitchenController.readyOrder);

// Flag item unavailable
router.post('/orders/:orderId/items/:itemId/unavailable', KitchenController.markItemUnavailable);

// Kitchen history
router.get('/orders/history', KitchenController.getOrderHistory);

module.exports = router;
