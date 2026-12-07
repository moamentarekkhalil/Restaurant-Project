const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../config/db');
const Table = require('../models/Table');
const TableSession = require('../models/TableSession');
const QRService = require('../services/qrService');

describe('QR Resolution and Table Session Lifecycle', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    await connectDB();
    await Table.deleteMany({});
    await TableSession.deleteMany({});

    await Table.create([
      { tableNumber: 1, qrToken: 'tok-table-1', isActive: true },
      { tableNumber: 2, qrToken: 'tok-table-2', isActive: true },
      { tableNumber: 3, qrToken: 'tok-table-3', isActive: false }
    ]);
  });

  after(async () => {
    await disconnectDB();
  });

  test('Creates a new active session on first QR scan of unoccupied table', async () => {
    const result = await QRService.resolveTableSession('tok-table-1');
    assert.equal(result.isNewSession, true);
    assert.equal(result.table.tableNumber, 1);
    assert.equal(result.session.status, 'ACTIVE');

    const tableInDb = await Table.findOne({ tableNumber: 1 });
    assert.equal(tableInDb.currentSessionId.toString(), result.session._id.toString());
  });

  test('Reuses existing active session on subsequent scans of same table', async () => {
    const secondScan = await QRService.resolveTableSession('tok-table-1');
    assert.equal(secondScan.isNewSession, false);
    
    // Verify total sessions for Table 1 is still exactly 1
    const sessions = await TableSession.find({ tableNumber: 1 });
    assert.equal(sessions.length, 1);
  });

  test('Rejects inactive tables with 403 error', async () => {
    await assert.rejects(
      async () => {
        await QRService.resolveTableSession('tok-table-3');
      },
      { message: /is currently inactive/ }
    );
  });

  test('Rejects invalid QR token with 404 error', async () => {
    await assert.rejects(
      async () => {
        await QRService.resolveTableSession('non-existent-token');
      },
      { message: /Invalid table QR code/ }
    );
  });
});
