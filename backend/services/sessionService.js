const TableSession = require('../models/TableSession');
const Table = require('../models/Table');
const Order = require('../models/Order');
const { AppError } = require('../utils/apiResponse');

class SessionService {
  /**
   * Retrieves session details, all its orders, and calculated invoice.
   * Determines whether the session is eligible for payment and closure.
   */
  static async getSessionDetails(sessionId) {
    const session = await TableSession.findById(sessionId);
    if (!session) {
      throw new AppError('Table session not found.', 404);
    }

    const table = await Table.findById(session.tableId);
    const orders = await Order.find({ tableSessionId: session._id }).sort({ createdAt: 1 });

    // Calculate final invoice: ONLY orders in 'READY' status contribute!
    const readyOrders = orders.filter(o => o.status === 'READY');
    const invoiceTotal = readyOrders.reduce((sum, o) => sum + o.totalAmount, 0);

    // Eligibility check for session closure
    // 1. Session must be ACTIVE
    // 2. All orders must be in final state ('READY' or 'CANCELLED')
    // 3. No order item can be in 'UNAVAILABLE_AWAITING_DECISION'
    const nonFinalOrders = orders.filter(o => o.status !== 'READY' && o.status !== 'CANCELLED');
    const ordersWithPendingDecisions = orders.filter(o =>
      o.items.some(i => i.itemDecisionStatus === 'UNAVAILABLE_AWAITING_DECISION')
    );

    const blockerReasons = [];
    if (session.status !== 'ACTIVE') {
      blockerReasons.push('Session is already closed.');
    }
    if (nonFinalOrders.length > 0) {
      blockerReasons.push(`${nonFinalOrders.length} order(s) are still in progress or not yet ready.`);
    }
    if (ordersWithPendingDecisions.length > 0) {
      blockerReasons.push(`${ordersWithPendingDecisions.length} order(s) have unresolved item decisions.`);
    }

    const canCheckout = session.status === 'ACTIVE' && blockerReasons.length === 0;

    return {
      session,
      table,
      orders,
      readyOrdersCount: readyOrders.length,
      cancelledOrdersCount: orders.filter(o => o.status === 'CANCELLED').length,
      invoiceTotal: Math.round(invoiceTotal * 100) / 100,
      canCheckout,
      blockerReasons
    };
  }

  /**
   * Processes payment and completes the table session.
   * Frees the table so it becomes available for new guests.
   */
  static async checkoutAndPaySession(sessionId, { method, cashierNote = '' }) {
    if (!method || !['CASH', 'VISA'].includes(method)) {
      throw new AppError('Payment method must be either CASH or VISA.', 400);
    }

    const { session, table, orders, invoiceTotal, canCheckout, blockerReasons } =
      await this.getSessionDetails(sessionId);

    if (!canCheckout) {
      throw new AppError(`Cannot close session: ${blockerReasons.join(' ')}`, 400);
    }

    // Set session as completed and record payment
    session.status = 'COMPLETED';
    session.totalAmount = invoiceTotal;
    session.closedAt = new Date();
    session.payment = {
      method,
      amount: invoiceTotal,
      paidAt: new Date(),
      cashierNote: cashierNote || ''
    };

    await session.save();

    // Free the table
    if (table) {
      table.currentSessionId = null;
      await table.save();
    }

    return {
      session,
      table,
      invoiceTotal,
      payment: session.payment
    };
  }

  /**
   * Cashier overview: returns all 4 tables with current status and active session info
   */
  static async getTablesOverview() {
    const tables = await Table.find().sort({ tableNumber: 1 });
    const overview = [];

    for (const table of tables) {
      let activeSession = null;
      let ordersCount = 0;
      let sessionTotal = 0;
      let nonFinalOrdersCount = 0;

      if (table.currentSessionId) {
        activeSession = await TableSession.findById(table.currentSessionId);
        if (activeSession && activeSession.status === 'ACTIVE') {
          const orders = await Order.find({ tableSessionId: activeSession._id });
          ordersCount = orders.length;
          sessionTotal = orders
            .filter(o => o.status === 'READY')
            .reduce((sum, o) => sum + o.totalAmount, 0);
          nonFinalOrdersCount = orders.filter(
            o => o.status !== 'READY' && o.status !== 'CANCELLED'
          ).length;
        } else {
          // If referenced session is not active, clear table reference
          table.currentSessionId = null;
          await table.save();
          activeSession = null;
        }
      }

      overview.push({
        tableId: table._id,
        tableNumber: table.tableNumber,
        qrToken: table.qrToken,
        isActive: table.isActive,
        isOccupied: !!activeSession,
        activeSessionId: activeSession ? activeSession._id : null,
        startedAt: activeSession ? activeSession.startedAt : null,
        ordersCount,
        nonFinalOrdersCount,
        sessionTotal: Math.round(sessionTotal * 100) / 100,
        paymentStatus: activeSession ? (activeSession.payment ? 'PAID' : 'UNPAID') : 'N/A'
      });
    }

    return overview;
  }
}

module.exports = SessionService;
