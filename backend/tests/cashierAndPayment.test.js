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
const SessionService = require('../services/sessionService');

describe('Cashier Checkout, Invoice Calculation, and Session Closure', () => {
  let table;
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

    table = await Table.create({ tableNumber: 1, qrToken: 'tok-1', isActive: true });
    session = await TableSession.create({ tableId: table._id, tableNumber: 1, status: 'ACTIVE' });
    table.currentSessionId = session._id;
    await table.save();

    const cat = await Category.create({ name: 'Drinks' });
    product = await Product.create({ categoryId: cat._id, name: 'Lemonade', basePrice: 50, isAvailable: true });
  });

  after(async () => {
    await disconnectDB();
  });

  test('Invoice includes ONLY completed READY orders; CANCELLED orders are excluded', async () => {
    // Order 1: READY (100)
    const { order: o1 } = await OrderService.submitOrder({
      tableSessionId: session._id.toString(),
      items: [{ productId: product._id.toString(), quantity: 2 }]
    });
    await OrderService.updateOrderStatus(o1._id.toString(), 'ACCEPTED');
    await OrderService.updateOrderStatus(o1._id.toString(), 'IN_PROGRESS');
    await OrderService.updateOrderStatus(o1._id.toString(), 'READY');

    // Order 2: CANCELLED (50)
    const { order: o2 } = await OrderService.submitOrder({
      tableSessionId: session._id.toString(),
      items: [{ productId: product._id.toString(), quantity: 1 }]
    });
    await OrderService.cancelOrder(o2._id.toString());

    const details = await SessionService.getSessionDetails(session._id.toString());
    assert.equal(details.invoiceTotal, 100);
    assert.equal(details.readyOrdersCount, 1);
    assert.equal(details.cancelledOrdersCount, 1);
    assert.equal(details.canCheckout, true);
  });

  test('Blocks checkout if an order is still in progress or not ready', async () => {
    // Submit Order 3: remains SUBMITTED
    await OrderService.submitOrder({
      tableSessionId: session._id.toString(),
      items: [{ productId: product._id.toString(), quantity: 1 }]
    });

    const details = await SessionService.getSessionDetails(session._id.toString());
    assert.equal(details.canCheckout, false);
    assert.ok(details.blockerReasons.some(r => r.includes('still in progress')));

    await assert.rejects(
      async () => {
        await SessionService.checkoutAndPaySession(session._id.toString(), { method: 'CASH' });
      },
      { message: /Cannot close session/ }
    );
  });

  test('Successful payment completes session and immediately frees table for next guest', async () => {
    // Delete non-ready orders to allow clean checkout
    await Order.deleteMany({ tableSessionId: session._id, status: { $ne: 'READY' } });

    const result = await SessionService.checkoutAndPaySession(session._id.toString(), {
      method: 'VISA',
      cashierNote: 'Terminal Approval #98721'
    });

    assert.equal(result.session.status, 'COMPLETED');
    assert.equal(result.session.payment.method, 'VISA');
    assert.equal(result.session.payment.amount, 100);
    assert.ok(result.session.closedAt);

    // Verify table is freed
    const tableAfter = await Table.findById(table._id);
    assert.equal(tableAfter.currentSessionId, null);
  });
});
