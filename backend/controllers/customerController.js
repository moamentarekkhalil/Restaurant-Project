const QRService = require('../services/qrService');
const OrderService = require('../services/orderService');
const Category = require('../models/Category');
const Product = require('../models/Product');
const { ApiResponse } = require('../utils/apiResponse');
const { SocketEvents } = require('../sockets/socketManager');

class CustomerController {
  // Resolve table QR code and return active table session
  static async resolveSession(req, res, next) {
    try {
      const { qrToken } = req.params;
      const result = await QRService.resolveTableSession(qrToken);
      if (result.isNewSession) {
        SocketEvents.emitSessionUpdated(result.session);
      }
      return ApiResponse.success(res, result, 'Session resolved successfully.');
    } catch (err) {
      next(err);
    }
  }

  // Get full menu: categories and available products
  static async getMenu(req, res, next) {
    try {
      const categories = await Category.find({ isActive: true }).sort({ displayOrder: 1 });
      const products = await Product.find({ isAvailable: true }).populate('categoryId');
      return ApiResponse.success(res, { categories, products }, 'Menu loaded successfully.');
    } catch (err) {
      next(err);
    }
  }

  // Submit an order
  static async submitOrder(req, res, next) {
    try {
      const { tableSessionId, items, idempotencyKey } = req.body;
      const { order, isDuplicate } = await OrderService.submitOrder({
        tableSessionId,
        items,
        idempotencyKey
      });

      if (!isDuplicate) {
        SocketEvents.emitNewOrder(order);
      }

      return ApiResponse.success(
        res,
        { order, isDuplicate },
        isDuplicate ? 'Order was already processed (duplicate request).' : 'Order submitted successfully.',
        isDuplicate ? 200 : 201
      );
    } catch (err) {
      next(err);
    }
  }

  // Get all orders for the current table session
  static async getSessionOrders(req, res, next) {
    try {
      const { sessionId } = req.params;
      const orders = await OrderService.getOrdersBySession(sessionId);
      return ApiResponse.success(res, orders, 'Session orders retrieved.');
    } catch (err) {
      next(err);
    }
  }

  // Modify an order before preparation starts
  static async modifyOrder(req, res, next) {
    try {
      const { orderId } = req.params;
      const { items } = req.body;
      const order = await OrderService.modifyOrder(orderId, items);
      SocketEvents.emitOrderModified(order);
      return ApiResponse.success(res, order, 'Order modified successfully.');
    } catch (err) {
      next(err);
    }
  }

  // Cancel an order before preparation starts
  static async cancelOrder(req, res, next) {
    try {
      const { orderId } = req.params;
      const { reason } = req.body;
      const order = await OrderService.cancelOrder(orderId, reason);
      SocketEvents.emitOrderCancelled(order);
      return ApiResponse.success(res, order, 'Order cancelled successfully.');
    } catch (err) {
      next(err);
    }
  }

  // Respond to an unavailable item decision
  static async handleItemDecision(req, res, next) {
    try {
      const { orderId, itemId } = req.params;
      const { action, replacementDetails } = req.body;
      const { order, resolvedItem } = await OrderService.resolveItemDecision(
        orderId,
        itemId,
        action,
        replacementDetails
      );
      SocketEvents.emitItemDecisionResolved(orderId, order.tableSessionId, resolvedItem, order);
      return ApiResponse.success(res, { order, resolvedItem }, 'Item decision processed successfully.');
    } catch (err) {
      next(err);
    }
  }
}

module.exports = CustomerController;
