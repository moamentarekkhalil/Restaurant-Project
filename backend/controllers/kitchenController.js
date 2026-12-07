const OrderService = require('../services/orderService');
const { ApiResponse } = require('../utils/apiResponse');
const { SocketEvents } = require('../sockets/socketManager');

class KitchenController {
  // Get all active incoming orders (SUBMITTED, ACCEPTED, IN_PROGRESS) in FIFO order
  static async getActiveOrders(req, res, next) {
    try {
      const orders = await OrderService.getKitchenActiveOrders();
      return ApiResponse.success(res, orders, 'Active kitchen orders retrieved.');
    } catch (err) {
      next(err);
    }
  }

  // Accept an incoming order (SUBMITTED -> ACCEPTED)
  static async acceptOrder(req, res, next) {
    try {
      const { orderId } = req.params;
      const order = await OrderService.updateOrderStatus(orderId, 'ACCEPTED');
      SocketEvents.emitOrderStatusUpdated(order);
      return ApiResponse.success(res, order, `Order #${order.orderNumber} accepted.`);
    } catch (err) {
      next(err);
    }
  }

  // Start preparation (ACCEPTED -> IN_PROGRESS)
  static async startOrder(req, res, next) {
    try {
      const { orderId } = req.params;
      const order = await OrderService.updateOrderStatus(orderId, 'IN_PROGRESS');
      SocketEvents.emitOrderStatusUpdated(order);
      return ApiResponse.success(res, order, `Order #${order.orderNumber} preparation started.`);
    } catch (err) {
      next(err);
    }
  }

  // Mark order ready (IN_PROGRESS -> READY)
  static async readyOrder(req, res, next) {
    try {
      const { orderId } = req.params;
      const order = await OrderService.updateOrderStatus(orderId, 'READY');
      SocketEvents.emitOrderStatusUpdated(order);
      return ApiResponse.success(res, order, `Order #${order.orderNumber} is ready.`);
    } catch (err) {
      next(err);
    }
  }

  // Flag an item in an order as unavailable
  static async markItemUnavailable(req, res, next) {
    try {
      const { orderId, itemId } = req.params;
      const { reason, replacementProductId } = req.body;
      const { order, affectedItem } = await OrderService.markItemUnavailable(
        orderId,
        itemId,
        reason,
        replacementProductId
      );
      SocketEvents.emitItemUnavailable(orderId, order.tableSessionId, affectedItem);
      return ApiResponse.success(res, { order, affectedItem }, 'Item flagged as unavailable.');
    } catch (err) {
      next(err);
    }
  }

  // Kitchen history: completed and cancelled orders
  static async getOrderHistory(req, res, next) {
    try {
      const limit = parseInt(req.query.limit, 10) || 30;
      const history = await OrderService.getKitchenHistoryOrders(limit);
      return ApiResponse.success(res, history, 'Kitchen history retrieved.');
    } catch (err) {
      next(err);
    }
  }
}

module.exports = KitchenController;
