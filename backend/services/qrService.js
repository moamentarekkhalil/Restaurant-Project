const Table = require('../models/Table');
const TableSession = require('../models/TableSession');
const { AppError } = require('../utils/apiResponse');

class QRService {
  /**
   * Resolves a table by its QR token and returns or creates an active session.
   * Protects against race conditions where multiple scans occur concurrently.
   *
   * @param {string} qrToken
   * @returns {Promise<{ table: Object, session: Object, isNewSession: boolean }>}
   */
  static async resolveTableSession(qrToken) {
    if (!qrToken || typeof qrToken !== 'string') {
      throw new AppError('Valid QR token is required.', 400);
    }

    const table = await Table.findOne({ qrToken: qrToken.trim() });
    if (!table) {
      throw new AppError('Invalid table QR code.', 404);
    }

    if (!table.isActive) {
      throw new AppError(`Table ${table.tableNumber} is currently inactive.`, 403);
    }

    // Check if table currently has an active session
    let session = await TableSession.findOne({
      tableId: table._id,
      status: 'ACTIVE'
    });

    if (session) {
      // Re-use active session
      if (!table.currentSessionId || table.currentSessionId.toString() !== session._id.toString()) {
        table.currentSessionId = session._id;
        await table.save();
      }
      return { table, session, isNewSession: false };
    }

    // No active session exists. Create one safely.
    try {
      session = new TableSession({
        tableId: table._id,
        tableNumber: table.tableNumber,
        status: 'ACTIVE',
        totalAmount: 0,
        startedAt: new Date()
      });
      await session.save();

      table.currentSessionId = session._id;
      await table.save();

      return { table, session, isNewSession: true };
    } catch (err) {
      // If concurrent request created an active session simultaneously (E11000 duplicate index)
      if (err.code === 11000) {
        const winningSession = await TableSession.findOne({
          tableId: table._id,
          status: 'ACTIVE'
        });
        if (winningSession) {
          return { table, session: winningSession, isNewSession: false };
        }
      }
      throw err;
    }
  }
}

module.exports = QRService;
