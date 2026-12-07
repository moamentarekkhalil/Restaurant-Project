const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/adminController');
const AdminAuthController = require('../controllers/adminAuthController');
const { requireAdminAuth } = require('../middleware/adminAuth');

// Public Admin Authentication & New Admin Request routes
router.post('/auth/login', AdminAuthController.login);
router.post('/auth/request-access', AdminAuthController.requestAccess);
router.get('/auth/request-status', AdminAuthController.checkRequestStatus);

// Protected Admin routes (Require approved PRIMARY_ADMIN or ADMIN token)
router.use(requireAdminAuth);

router.get('/auth/me', AdminAuthController.getMe);

// Dashboard statistics & charts data
router.get('/stats', AdminController.getDashboardStats);
router.get('/categories', AdminController.getCategories);

// Inventory & product management
router.post('/products', AdminController.createProduct);
router.delete('/products/:productId', AdminController.deleteProduct);
router.put('/products/:productId', AdminController.updateProduct);
router.patch('/products/:productId/availability', AdminController.toggleProductAvailability);
router.post('/menu/reload-seed', AdminController.reloadMenuFromSeed);

// Access Requests & Staff Management:
// Both PRIMARY_ADMIN and ADMIN can manage CHEF/CASHIER requests; ADMIN accounts are enforced as PRIMARY_ADMIN-only inside the controller.
router.get('/access-requests', AdminAuthController.listAccessRequests);
router.post('/staff-accounts', AdminAuthController.createStaffAccount);
router.post('/access-requests/:adminId/approve', AdminAuthController.approveRequest);
router.post('/access-requests/:adminId/reject', AdminAuthController.rejectRequest);
router.delete('/access-requests/:adminId', AdminAuthController.deleteAdminUser);

module.exports = router;
