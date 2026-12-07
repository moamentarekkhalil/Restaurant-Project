const Order = require('../models/Order');
const Table = require('../models/Table');
const TableSession = require('../models/TableSession');
const Product = require('../models/Product');
const PricingService = require('./pricingService');
const { generateOrderNumber } = require('../utils/orderNumberGenerator');
const { AppError } = require('../utils/apiResponse');

class OrderService {
  /**
   * Submits a new order for a table session.
   * Recalculates all pricing server-side and applies idempotency protection.
   */
  static async submitOrder({ tableSessionId, items, idempotencyKey }) {
    if (!tableSessionId) {
      throw new AppError('Table session ID is required.', 400);
    }

    // 1. Validate session
    const session = await TableSession.findById(tableSessionId);
    if (!session) {
      throw new AppError('Table session not found.', 404);
    }
    if (session.status !== 'ACTIVE') {
      throw new AppError('Cannot submit order: Table session is no longer active.', 400);
    }

    // 2. Check idempotency key if provided
    if (idempotencyKey) {
      const existingOrder = await Order.findOne({
        tableSessionId: session._id,
        idempotencyKey
      });
      if (existingOrder) {
        return { order: existingOrder, isDuplicate: true };
      }
    }

    // 3. Validate items and calculate server-side prices
    const { validatedItems, totalAmount } = await PricingService.calculateOrderPrice(items);

    // 4. Generate order number
    const orderNumber = await generateOrderNumber();

    // 5. Create Order
    const order = new Order({
      orderNumber,
      tableSessionId: session._id,
      tableId: session.tableId,
      tableNumber: session.tableNumber,
      status: 'SUBMITTED',
      idempotencyKey: idempotencyKey || null,
      items: validatedItems,
      totalAmount,
      submittedAt: new Date()
    });

    await order.save();
    return { order, isDuplicate: false };
  }

  /**
   * Modifies an existing order.
   * Allowed ONLY when status is SUBMITTED or ACCEPTED (strictly before IN_PROGRESS).
   */
  static async modifyOrder(orderId, newItems) {
    const order = await Order.findById(orderId);
    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    if (order.status !== 'SUBMITTED' && order.status !== 'ACCEPTED') {
      throw new AppError(`Cannot modify order #${order.orderNumber}: preparation has already started (${order.status}).`, 400);
    }

    const { validatedItems, totalAmount } = await PricingService.calculateOrderPrice(newItems);

    order.items = validatedItems;
    order.totalAmount = totalAmount;
    await order.save();

    return order;
  }

  /**
   * Cancels an order.
   * Allowed ONLY before IN_PROGRESS.
   */
  static async cancelOrder(orderId, reason = 'Cancelled by customer') {
    const order = await Order.findById(orderId);
    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    if (order.status !== 'SUBMITTED' && order.status !== 'ACCEPTED') {
      throw new AppError(`Cannot cancel order #${order.orderNumber}: status is ${order.status}. Cancellation is only allowed before IN_PROGRESS.`, 400);
    }

    order.status = 'CANCELLED';
    order.cancelledAt = new Date();
    await order.save();

    return order;
  }

  /**
   * Updates order lifecycle status (Kitchen transitions):
   * SUBMITTED -> ACCEPTED -> IN_PROGRESS -> READY
   */
  static async updateOrderStatus(orderId, targetStatus) {
    const order = await Order.findById(orderId);
    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    const validTransitions = {
      SUBMITTED: ['ACCEPTED', 'CANCELLED'],
      ACCEPTED: ['IN_PROGRESS', 'CANCELLED'],
      IN_PROGRESS: ['READY'],
      READY: [],
      CANCELLED: []
    };

    const allowed = validTransitions[order.status] || [];
    if (!allowed.includes(targetStatus)) {
      throw new AppError(
        `Invalid status transition from ${order.status} to ${targetStatus} for order #${order.orderNumber}.`,
        400
      );
    }

    order.status = targetStatus;
    const now = new Date();

    if (targetStatus === 'ACCEPTED') order.acceptedAt = now;
    if (targetStatus === 'IN_PROGRESS') order.startedAt = now;
    if (targetStatus === 'READY') order.readyAt = now;
    if (targetStatus === 'CANCELLED') order.cancelledAt = now;

    await order.save();
    return order;
  }

  /**
   * Kitchen flags an item in an order as unavailable.
   * Customer must then be notified to either remove or replace.
   */
  static async markItemUnavailable(orderId, itemId, reason = 'Out of stock', replacementProductId = null) {
    const order = await Order.findById(orderId);
    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    if (order.status === 'READY' || order.status === 'CANCELLED') {
      throw new AppError(`Cannot mark item unavailable on ${order.status} order.`, 400);
    }

    const item = order.items.find(i => i.itemId === itemId);
    if (!item) {
      throw new AppError('Item not found in order.', 404);
    }

    item.itemDecisionStatus = 'UNAVAILABLE_AWAITING_DECISION';
    item.unavailabilityReason = reason;

    if (replacementProductId) {
      const replacementProduct = await Product.findById(replacementProductId);
      if (replacementProduct && replacementProduct.isAvailable) {
        item.replacementOffer = {
          productId: replacementProduct._id,
          productName: replacementProduct.name,
          unitPrice: replacementProduct.basePrice,
          variation: null,
          addOns: []
        };
      }
    }

    await order.save();
    return { order, affectedItem: item };
  }

  /**
   * Customer resolves an unavailable item decision:
   * Action can be 'REMOVE' or 'REPLACE'
   */
  static async resolveItemDecision(orderId, itemId, action, replacementDetails = null) {
    const order = await Order.findById(orderId);
    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    const item = order.items.find(i => i.itemId === itemId);
    if (!item) {
      throw new AppError('Item not found in order.', 404);
    }

    if (item.itemDecisionStatus !== 'UNAVAILABLE_AWAITING_DECISION') {
      throw new AppError('This item is not currently awaiting a decision.', 400);
    }

    if (action === 'REMOVE') {
      item.itemDecisionStatus = 'REMOVED_BY_CUSTOMER';
    } else if (action === 'REPLACE') {
      // If customer accepts suggested replacement or chooses a replacement
      let repProduct;
      if (replacementDetails && replacementDetails.productId) {
        repProduct = await Product.findById(replacementDetails.productId);
      } else if (item.replacementOffer && item.replacementOffer.productId) {
        repProduct = await Product.findById(item.replacementOffer.productId);
      }

      if (!repProduct || !repProduct.isAvailable) {
        throw new AppError('Selected replacement is unavailable.', 400);
      }

      // Re-snapshot item with replacement product
      item.productId = repProduct._id;
      item.productName = repProduct.name;
      item.productImage = repProduct.image || '';
      item.unitPrice = repProduct.basePrice;
      item.selectedVariation = null;
      item.selectedAddOns = [];
      item.itemDecisionStatus = 'RESOLVED';
      item.unavailabilityReason = '';
      item.replacementOffer = null;
    } else {
      throw new AppError('Invalid action. Must be REMOVE or REPLACE.', 400);
    }

    // Recalculate order total amount: sum active or resolved items
    let newTotal = 0;
    let activeItemCount = 0;

    for (const it of order.items) {
      if (it.itemDecisionStatus !== 'REMOVED_BY_CUSTOMER') {
        newTotal += (it.unitPrice * it.quantity);
        activeItemCount++;
      }
    }

    order.totalAmount = Math.round(newTotal * 100) / 100;

    // If all items were removed by customer, automatically cancel the entire order
    if (activeItemCount === 0) {
      order.status = 'CANCELLED';
      order.cancelledAt = new Date();
    }

    await order.save();
    return { order, resolvedItem: item };
  }

  /**
   * Retrieves all orders for a table session
   */
  static async getOrdersBySession(tableSessionId) {
    return Order.find({ tableSessionId }).sort({ createdAt: 1 });
  }

  /**
   * Retrieves active orders for Kitchen (SUBMITTED, ACCEPTED, IN_PROGRESS) in arrival order
   */
  static async getKitchenActiveOrders() {
    return Order.find({
      status: { $in: ['SUBMITTED', 'ACCEPTED', 'IN_PROGRESS'] }
    }).sort({ createdAt: 1 });
  }

  /**
   * Retrieves completed / cancelled orders for Kitchen history
   */
  static async getKitchenHistoryOrders(limit = 20) {
    return Order.find({
      status: { $in: ['READY', 'CANCELLED'] }
    }).sort({ updatedAt: -1 }).limit(limit);
  }
}

module.exports = OrderService;
