const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../config/db');
const Table = require('../models/Table');
const TableSession = require('../models/TableSession');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Order = require('../models/Order');
const OrderService = require('../services/orderService');

describe('Item Unavailability Post-Submission Workflow', () => {
  let session;
  let p1, p2;

  before(async () => {
    process.env.NODE_ENV = 'test';
    await connectDB();
    await Table.deleteMany({});
    await TableSession.deleteMany({});
    await Category.deleteMany({});
    await Product.deleteMany({});
    await Order.deleteMany({});

    const table = await Table.create({ tableNumber: 1, qrToken: 'tok-1', isActive: true });
    session = await TableSession.create({ tableId: table._id, tableNumber: 1, status: 'ACTIVE' });

    const cat = await Category.create({ name: 'Shawarma' });
    p1 = await Product.create({ categoryId: cat._id, name: 'Chicken Shawarma', basePrice: 80, isAvailable: true });
    p2 = await Product.create({ categoryId: cat._id, name: 'Beef Shawarma', basePrice: 90, isAvailable: true });
  });

  after(async () => {
    await disconnectDB();
  });

  test('Kitchen flags item as unavailable; status transitions to UNAVAILABLE_AWAITING_DECISION', async () => {
    const { order } = await OrderService.submitOrder({
      tableSessionId: session._id.toString(),
      items: [
        { productId: p1._id.toString(), quantity: 1 },
        { productId: p2._id.toString(), quantity: 1 }
      ]
    });

    const targetItemId = order.items[0].itemId;

    const { affectedItem } = await OrderService.markItemUnavailable(
      order._id.toString(),
      targetItemId,
      'Chicken ran out',
      p2._id.toString()
    );

    assert.equal(affectedItem.itemDecisionStatus, 'UNAVAILABLE_AWAITING_DECISION');
    assert.equal(affectedItem.unavailabilityReason, 'Chicken ran out');
    assert.equal(affectedItem.replacementOffer.productName, 'Beef Shawarma');
  });

  test('Customer removes unavailable item; order total updates correctly', async () => {
    const { order } = await OrderService.submitOrder({
      tableSessionId: session._id.toString(),
      items: [
        { productId: p1._id.toString(), quantity: 2 }, // 160
        { productId: p2._id.toString(), quantity: 1 }  // 90 (Total: 250)
      ]
    });

    const item1Id = order.items[0].itemId;
    await OrderService.markItemUnavailable(order._id.toString(), item1Id, 'Out of stock');

    // Customer removes item1
    const { order: updatedOrder, resolvedItem } = await OrderService.resolveItemDecision(
      order._id.toString(),
      item1Id,
      'REMOVE'
    );

    assert.equal(resolvedItem.itemDecisionStatus, 'REMOVED_BY_CUSTOMER');
    assert.equal(updatedOrder.totalAmount, 90); // Only item 2 remains
  });

  test('Customer accepts replacement; item is replaced and order recalculated', async () => {
    const { order } = await OrderService.submitOrder({
      tableSessionId: session._id.toString(),
      items: [{ productId: p1._id.toString(), quantity: 1 }] // 80
    });

    const itemId = order.items[0].itemId;
    await OrderService.markItemUnavailable(order._id.toString(), itemId, 'Chicken out', p2._id.toString());

    // Customer accepts replacement p2 (Beef Shawarma, 90)
    const { order: updatedOrder, resolvedItem } = await OrderService.resolveItemDecision(
      order._id.toString(),
      itemId,
      'REPLACE',
      { productId: p2._id.toString() }
    );

    assert.equal(resolvedItem.itemDecisionStatus, 'RESOLVED');
    assert.equal(resolvedItem.productName, 'Beef Shawarma');
    assert.equal(updatedOrder.totalAmount, 90);
  });
});
