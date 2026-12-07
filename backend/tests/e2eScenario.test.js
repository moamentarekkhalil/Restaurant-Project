const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { connectDB, disconnectDB } = require('../config/db');
const app = require('../app');
const Table = require('../models/Table');
const TableSession = require('../models/TableSession');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Order = require('../models/Order');
const AdminUser = require('../models/AdminUser');
const env = require('../config/env');
const { seedDatabaseIfEmpty } = require('../seed/seedData');

describe('Full-Lifecycle End-to-End Scenario (20-Step Master Test)', () => {
  let table1;
  let session1Id;
  let order1Id;
  let order2Id;
  let productA;
  let productB;
  let chefToken = '';
  let cashierToken = '';

  before(async () => {
    process.env.NODE_ENV = 'test';
    await connectDB();
    await Table.deleteMany({});
    await TableSession.deleteMany({});
    await Category.deleteMany({});
    await Product.deleteMany({});
    await Order.deleteMany({});
    await AdminUser.deleteMany({});

    await seedDatabaseIfEmpty();

    const chefLogin = await request(app).post('/api/kitchen/auth/login').send({
      email: env.DEFAULT_CHEF_EMAIL,
      password: env.DEFAULT_CHEF_PASSWORD
    });
    chefToken = chefLogin.body.data.token;

    const cashierLogin = await request(app).post('/api/cashier/auth/login').send({
      email: env.DEFAULT_CASHIER_EMAIL,
      password: env.DEFAULT_CASHIER_PASSWORD
    });
    cashierToken = cashierLogin.body.data.token;

    table1 = await Table.findOne({ tableNumber: 1 });
    const products = await Product.find({ isAvailable: true });
    productA = products[0];
    productB = products[1];
  });

  after(async () => {
    await disconnectDB();
  });

  test('Step 1 & 2: Customer scans Table 1 QR -> A new session is created', async () => {
    const res = await request(app)
      .get(`/api/customer/session/resolve/${table1.qrToken}`)
      .expect(200);

    assert.equal(res.body.success, true);
    assert.equal(res.body.data.isNewSession, true);
    assert.equal(res.body.data.table.tableNumber, 1);
    assert.equal(res.body.data.session.status, 'ACTIVE');

    session1Id = res.body.data.session._id;
  });

  test('Step 3 & 4: Customer submits Order 1 -> Kitchen receives Order 1 in active queue', async () => {
    const orderPayload = {
      tableSessionId: session1Id,
      items: [
        {
          productId: productA._id.toString(),
          quantity: 2,
          selectedVariation: productA.variations[0] ? { name: productA.variations[0].name } : null
        }
      ]
    };

    const submitRes = await request(app)
      .post('/api/customer/orders')
      .send(orderPayload)
      .expect(201);

    assert.equal(submitRes.body.success, true);
    assert.equal(submitRes.body.data.order.status, 'SUBMITTED');
    order1Id = submitRes.body.data.order._id;

    // Kitchen retrieves active queue
    const kitchenRes = await request(app)
      .get('/api/kitchen/orders/active')
      .set('Authorization', `Bearer ${chefToken}`)
      .expect(200);

    const receivedOrder = kitchenRes.body.data.find(o => o._id === order1Id);
    assert.ok(receivedOrder);
    assert.equal(receivedOrder.status, 'SUBMITTED');
  });

  test('Step 5 & 6: Kitchen accepts it -> Order transitions to ACCEPTED', async () => {
    const acceptRes = await request(app)
      .post(`/api/kitchen/orders/${order1Id}/accept`)
      .set('Authorization', `Bearer ${chefToken}`)
      .expect(200);

    assert.equal(acceptRes.body.data.status, 'ACCEPTED');

    // Customer checks session orders
    const custRes = await request(app)
      .get(`/api/customer/sessions/${session1Id}/orders`)
      .expect(200);

    const o1 = custRes.body.data.find(o => o._id === order1Id);
    assert.equal(o1.status, 'ACCEPTED');
  });

  test('Step 7: Kitchen starts preparation -> Order transitions to IN_PROGRESS', async () => {
    const startRes = await request(app)
      .post(`/api/kitchen/orders/${order1Id}/start`)
      .set('Authorization', `Bearer ${chefToken}`)
      .expect(200);

    assert.equal(startRes.body.data.status, 'IN_PROGRESS');
  });

  test('Step 8: Customer attempts to modify the order and is PREVENTED by backend rules', async () => {
    const modRes = await request(app)
      .put(`/api/customer/orders/${order1Id}`)
      .send({
        items: [{ productId: productA._id.toString(), quantity: 10 }]
      })
      .expect(400);

    assert.equal(modRes.body.success, false);
    assert.match(modRes.body.message, /preparation has already started/);
  });

  test('Step 9: Kitchen marks Order 1 ready', async () => {
    const readyRes = await request(app)
      .post(`/api/kitchen/orders/${order1Id}/ready`)
      .set('Authorization', `Bearer ${chefToken}`)
      .expect(200);

    assert.equal(readyRes.body.data.status, 'READY');
  });

  test('Step 10 & 11: Companion diner scans same Table 1 QR -> Same active session is reused', async () => {
    const secondScanRes = await request(app)
      .get(`/api/customer/session/resolve/${table1.qrToken}`)
      .expect(200);

    assert.equal(secondScanRes.body.data.isNewSession, false);
    assert.equal(secondScanRes.body.data.session._id, session1Id);
  });

  test('Step 12 & 13: Second customer submits Order 2 -> Kitchen receives Order 2', async () => {
    const order2Payload = {
      tableSessionId: session1Id,
      items: [
        {
          productId: productB._id.toString(),
          quantity: 1
        }
      ]
    };

    const submitRes = await request(app)
      .post('/api/customer/orders')
      .send(order2Payload)
      .expect(201);

    order2Id = submitRes.body.data.order._id;
    assert.equal(submitRes.body.data.order.status, 'SUBMITTED');

    const activeRes = await request(app)
      .get('/api/kitchen/orders/active')
      .set('Authorization', `Bearer ${chefToken}`)
      .expect(200);

    assert.ok(activeRes.body.data.some(o => o._id === order2Id));
  });

  test('Step 14: Order 2 progresses and is completed (READY)', async () => {
    await request(app).post(`/api/kitchen/orders/${order2Id}/accept`).set('Authorization', `Bearer ${chefToken}`).expect(200);
    await request(app).post(`/api/kitchen/orders/${order2Id}/start`).set('Authorization', `Bearer ${chefToken}`).expect(200);
    const readyRes = await request(app).post(`/api/kitchen/orders/${order2Id}/ready`).set('Authorization', `Bearer ${chefToken}`).expect(200);
    assert.equal(readyRes.body.data.status, 'READY');
  });

  test('Step 15 & 16: Cashier sees both orders and calculates accurate session invoice', async () => {
    const sessionDetailsRes = await request(app)
      .get(`/api/cashier/sessions/${session1Id}`)
      .set('Authorization', `Bearer ${cashierToken}`)
      .expect(200);

    const details = sessionDetailsRes.body.data;
    assert.equal(details.orders.length, 2);
    assert.equal(details.readyOrdersCount, 2);
    assert.equal(details.canCheckout, true);

    const o1 = details.orders.find(o => o._id === order1Id);
    const o2 = details.orders.find(o => o._id === order2Id);
    assert.equal(details.invoiceTotal, o1.totalAmount + o2.totalAmount);
  });

  test('Step 17, 18 & 19: Cashier confirms payment -> Session completed & Table 1 freed', async () => {
    const payRes = await request(app)
      .post(`/api/cashier/sessions/${session1Id}/pay`)
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({
        method: 'CASH',
        cashierNote: 'Cashier Register #1 Received'
      })
      .expect(200);

    assert.equal(payRes.body.data.session.status, 'COMPLETED');
    assert.equal(payRes.body.data.session.payment.method, 'CASH');

    // Verify table is no longer occupied in Cashier overview
    const overviewRes = await request(app)
      .get('/api/cashier/tables')
      .set('Authorization', `Bearer ${cashierToken}`)
      .expect(200);

    const t1 = overviewRes.body.data.find(t => t.tableNumber === 1);
    assert.equal(t1.isOccupied, false);
    assert.equal(t1.activeSessionId, null);
  });

  test('Step 20: New QR scan on Table 1 creates a fresh new session', async () => {
    const newScanRes = await request(app)
      .get(`/api/customer/session/resolve/${table1.qrToken}`)
      .expect(200);

    assert.equal(newScanRes.body.data.isNewSession, true);
    assert.notEqual(newScanRes.body.data.session._id, session1Id);
    assert.equal(newScanRes.body.data.session.status, 'ACTIVE');
  });
});
