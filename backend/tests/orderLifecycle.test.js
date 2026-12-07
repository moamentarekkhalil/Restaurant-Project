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

describe('Order Lifecycle, Modifications, and Idempotency', () => {
  let session;
  let product;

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
    table.currentSessionId = session._id;
    await table.save();

    const category = await Category.create({ name: 'Grills' });
    product = await Product.create({
      categoryId: category._id,
      name: 'Shish Tawook',
      basePrice: 150,
      isAvailable: true
    });
  });

  after(async () => {
    await disconnectDB();
  });

  test('Submits an order and creates snapshot items', async () => {
    const { order, isDuplicate } = await OrderService.submitOrder({
      tableSessionId: session._id.toString(),
      items: [{ productId: product._id.toString(), quantity: 2 }]
    });

    assert.equal(isDuplicate, false);
    assert.equal(order.status, 'SUBMITTED');
    assert.equal(order.totalAmount, 300);
    assert.equal(order.items[0].productName, 'Shish Tawook');
    assert.ok(order.orderNumber.startsWith('ORD-'));
  });

  test('Prevents duplicate submissions via Idempotency Key', async () => {
    const idemKey = 'idem-unique-key-999';
    const payload = {
      tableSessionId: session._id.toString(),
      items: [{ productId: product._id.toString(), quantity: 1 }],
      idempotencyKey: idemKey
    };

    const first = await OrderService.submitOrder(payload);
    assert.equal(first.isDuplicate, false);

    const second = await OrderService.submitOrder(payload);
    assert.equal(second.isDuplicate, true);
    assert.equal(second.order._id.toString(), first.order._id.toString());
  });

  test('Allows modification and cancellation before IN_PROGRESS', async () => {
    const { order } = await OrderService.submitOrder({
      tableSessionId: session._id.toString(),
      items: [{ productId: product._id.toString(), quantity: 1 }]
    });

    // Kitchen accepts
    const acceptedOrder = await OrderService.updateOrderStatus(order._id.toString(), 'ACCEPTED');
    assert.equal(acceptedOrder.status, 'ACCEPTED');

    // Customer modifies quantity to 3 while ACCEPTED
    const modified = await OrderService.modifyOrder(order._id.toString(), [
      { productId: product._id.toString(), quantity: 3 }
    ]);
    assert.equal(modified.totalAmount, 450);
  });

  test('Prevents modification or cancellation once order is IN_PROGRESS', async () => {
    const { order } = await OrderService.submitOrder({
      tableSessionId: session._id.toString(),
      items: [{ productId: product._id.toString(), quantity: 1 }]
    });

    await OrderService.updateOrderStatus(order._id.toString(), 'ACCEPTED');
    await OrderService.updateOrderStatus(order._id.toString(), 'IN_PROGRESS');

    // Modification attempt should fail
    await assert.rejects(
      async () => {
        await OrderService.modifyOrder(order._id.toString(), [
          { productId: product._id.toString(), quantity: 5 }
        ]);
      },
      { message: /preparation has already started/ }
    );

    // Cancellation attempt should fail
    await assert.rejects(
      async () => {
        await OrderService.cancelOrder(order._id.toString());
      },
      { message: /Cancellation is only allowed before IN_PROGRESS/ }
    );
  });

  test('Enforces strictly valid status transitions (SUBMITTED -> ACCEPTED -> IN_PROGRESS -> READY)', async () => {
    const { order } = await OrderService.submitOrder({
      tableSessionId: session._id.toString(),
      items: [{ productId: product._id.toString(), quantity: 1 }]
    });

    // Illegal skip: SUBMITTED directly to READY must fail
    await assert.rejects(
      async () => {
        await OrderService.updateOrderStatus(order._id.toString(), 'READY');
      },
      { message: /Invalid status transition/ }
    );

    // Proper sequence
    const acc = await OrderService.updateOrderStatus(order._id.toString(), 'ACCEPTED');
    assert.equal(acc.status, 'ACCEPTED');

    const inp = await OrderService.updateOrderStatus(order._id.toString(), 'IN_PROGRESS');
    assert.equal(inp.status, 'IN_PROGRESS');

    const rdy = await OrderService.updateOrderStatus(order._id.toString(), 'READY');
    assert.equal(rdy.status, 'READY');
  });
});
