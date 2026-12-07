const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../app');
const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const AdminUser = require('../models/AdminUser');
const Category = require('../models/Category');
const { ensurePrimaryAdmin } = require('../seed/seedData');

describe('Admin Auth, Access Requests, Primary Admin Approvals & Product Validation', () => {
  let primaryToken = '';
  let secondaryToken = '';
  let pendingAdminId = '';
  let rejectedAdminId = '';
  let sampleCategoryId = '';

  before(async () => {
    process.env.NODE_ENV = 'test';
    await connectDB();
    await AdminUser.deleteMany({});
    await Category.deleteMany({});
    await ensurePrimaryAdmin();
    const cat = await Category.create({ name: 'Pizza', image: 'https://example.com/p.jpg', displayOrder: 1 });
    sampleCategoryId = cat._id.toString();
  });

  after(async () => {
    await disconnectDB();
  });

  test('Protected admin endpoints reject requests without a token (401)', async () => {
    const res = await request(app).get('/api/admin/stats');
    assert.equal(res.status, 401);
  });

  test('Primary Admin can log in with seeded credentials', async () => {
    const res = await request(app)
      .post('/api/admin/auth/login')
      .send({
        email: env.PRIMARY_ADMIN_EMAIL,
        password: env.PRIMARY_ADMIN_PASSWORD
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.admin.role, 'PRIMARY_ADMIN');
    assert.equal(res.body.data.admin.status, 'APPROVED');
    primaryToken = res.body.data.token;
  });

  test('New admin can submit an access request (PENDING status)', async () => {
    const res = await request(app)
      .post('/api/admin/auth/request-access')
      .send({
        name: 'Sara Manager',
        email: 'sara@robobite.com',
        password: 'password123',
        note: 'Branch Manager'
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.request.status, 'PENDING');
    assert.equal(res.body.data.request.role, 'ADMIN');
    pendingAdminId = res.body.data.request._id;
  });

  test('Pending admin cannot log in before Primary Admin approval (403)', async () => {
    const res = await request(app)
      .post('/api/admin/auth/login')
      .send({
        email: 'sara@robobite.com',
        password: 'password123'
      });

    assert.equal(res.status, 403);
    assert.equal(res.body.code, 'ACCOUNT_PENDING');
  });

  test('Public request-status endpoint reports PENDING accurately', async () => {
    const res = await request(app).get('/api/admin/auth/request-status?email=sara@robobite.com');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.found, true);
    assert.equal(res.body.data.status, 'PENDING');
  });

  test('Primary Admin can list and approve pending admin request', async () => {
    const listRes = await request(app)
      .get('/api/admin/access-requests')
      .set('Authorization', `Bearer ${primaryToken}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.pendingCount, 1);

    const approveRes = await request(app)
      .post(`/api/admin/access-requests/${pendingAdminId}/approve`)
      .set('Authorization', `Bearer ${primaryToken}`);
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.data.admin.status, 'APPROVED');
  });

  test('Approved secondary admin can log in and access dashboard stats, but cannot approve others', async () => {
    const loginRes = await request(app)
      .post('/api/admin/auth/login')
      .send({
        email: 'sara@robobite.com',
        password: 'password123'
      });

    assert.equal(loginRes.status, 200);
    secondaryToken = loginRes.body.data.token;
    assert.equal(loginRes.body.data.admin.role, 'ADMIN');

    const statsRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${secondaryToken}`);
    assert.equal(statsRes.status, 200);

    // Regular ADMIN can view CHEF/CASHIER requests (200), but gets 403 if trying to approve an ADMIN
    const listStaffRes = await request(app)
      .get('/api/admin/access-requests')
      .set('Authorization', `Bearer ${secondaryToken}`);
    assert.equal(listStaffRes.status, 200);

    const reqAdmin2 = await request(app)
      .post('/api/admin/auth/request-access')
      .send({ name: 'Another Admin', email: 'admin2@robobite.com', password: 'password123' });
    const approveAdminByRegular = await request(app)
      .post(`/api/admin/access-requests/${reqAdmin2.body.data.request._id}/approve`)
      .set('Authorization', `Bearer ${secondaryToken}`);
    assert.equal(approveAdminByRegular.status, 403);
  });

  test('Primary Admin can reject a request and rejected admin cannot log in', async () => {
    const reqRes = await request(app)
      .post('/api/admin/auth/request-access')
      .send({
        name: 'Unknown User',
        email: 'unknown@robobite.com',
        password: 'password123'
      });
    rejectedAdminId = reqRes.body.data.request._id;

    const rejRes = await request(app)
      .post(`/api/admin/access-requests/${rejectedAdminId}/reject`)
      .set('Authorization', `Bearer ${primaryToken}`);
    assert.equal(rejRes.status, 200);
    assert.equal(rejRes.body.data.admin.status, 'REJECTED');

    const loginRes = await request(app)
      .post('/api/admin/auth/login')
      .send({
        email: 'unknown@robobite.com',
        password: 'password123'
      });
    assert.equal(loginRes.status, 403);
    assert.equal(loginRes.body.code, 'ACCOUNT_REJECTED');
  });

  test('Create product rejects empty/invalid categoryId and accepts valid categoryId', async () => {
    const badRes = await request(app)
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${primaryToken}`)
      .send({ name: 'Test Dish', categoryId: '', basePrice: 90 });
    assert.equal(badRes.status, 400);

    const goodRes = await request(app)
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${primaryToken}`)
      .send({ name: 'Test Dish', categoryId: sampleCategoryId, basePrice: 90 });
    assert.equal(goodRes.status, 201);
    assert.equal(goodRes.body.data.name, 'Test Dish');
  });

  test('New Chef requests access -> Regular ADMIN approves -> Chef logs in & accesses Kitchen only', async () => {
    const reqRes = await request(app)
      .post('/api/kitchen/auth/request-access')
      .send({ name: 'Chef Karim', email: 'karim.chef@robobite.com', password: 'password123', note: 'Pizza Line' });
    assert.equal(reqRes.status, 201);
    assert.equal(reqRes.body.data.request.role, 'CHEF');
    assert.equal(reqRes.body.data.request.status, 'PENDING');
    const chefId = reqRes.body.data.request._id;

    // Pending chef cannot login
    const pendingLogin = await request(app)
      .post('/api/kitchen/auth/login')
      .send({ email: 'karim.chef@robobite.com', password: 'password123' });
    assert.equal(pendingLogin.status, 403);

    // Regular ADMIN (not just Primary Admin) can approve Chef!
    const approveRes = await request(app)
      .post(`/api/admin/access-requests/${chefId}/approve`)
      .set('Authorization', `Bearer ${secondaryToken}`);
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.data.admin.status, 'APPROVED');

    // Approved Chef logs in to Kitchen
    const loginRes = await request(app)
      .post('/api/kitchen/auth/login')
      .send({ email: 'karim.chef@robobite.com', password: 'password123' });
    assert.equal(loginRes.status, 200);
    const chefToken = loginRes.body.data.token;

    // Chef accesses Kitchen active orders (200), blocked from Cashier (403) & Admin (403)
    const kRes = await request(app).get('/api/kitchen/orders/active').set('Authorization', `Bearer ${chefToken}`);
    assert.equal(kRes.status, 200);
    const cRes = await request(app).get('/api/cashier/tables').set('Authorization', `Bearer ${chefToken}`);
    assert.equal(cRes.status, 403);
    const aRes = await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${chefToken}`);
    assert.equal(aRes.status, 403);
  });

  test('New Cashier requests access -> Primary Admin approves -> Cashier logs in & accesses Cashier only', async () => {
    const reqRes = await request(app)
      .post('/api/cashier/auth/request-access')
      .send({ name: 'Nour Cashier', email: 'nour.cashier@robobite.com', password: 'password123', note: 'Register 1' });
    assert.equal(reqRes.status, 201);
    assert.equal(reqRes.body.data.request.role, 'CASHIER');
    const cashierId = reqRes.body.data.request._id;

    // Primary Admin approves Cashier
    const approveRes = await request(app)
      .post(`/api/admin/access-requests/${cashierId}/approve`)
      .set('Authorization', `Bearer ${primaryToken}`);
    assert.equal(approveRes.status, 200);

    // Approved Cashier logs in to Cashier portal
    const loginRes = await request(app)
      .post('/api/cashier/auth/login')
      .send({ email: 'nour.cashier@robobite.com', password: 'password123' });
    assert.equal(loginRes.status, 200);
    const cashierToken = loginRes.body.data.token;

    // Cashier accesses Cashier tables (200), blocked from Kitchen (403) & Admin (403)
    const cRes = await request(app).get('/api/cashier/tables').set('Authorization', `Bearer ${cashierToken}`);
    assert.equal(cRes.status, 200);
    const kRes = await request(app).get('/api/kitchen/orders/active').set('Authorization', `Bearer ${cashierToken}`);
    assert.equal(kRes.status, 403);
    const aRes = await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${cashierToken}`);
    assert.equal(aRes.status, 403);
  });

  test('Public customer tables endpoint works without staff auth', async () => {
    const res = await request(app).get('/api/customer/tables');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });
});
