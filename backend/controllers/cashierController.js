const SessionService = require('../services/sessionService');
const { ApiResponse } = require('../utils/apiResponse');
const { SocketEvents } = require('../sockets/socketManager');

class CashierController {
  // Main screen: overview of all tables and active sessions
  static async getTablesOverview(req, res, next) {
    try {
      const overview = await SessionService.getTablesOverview();
      return ApiResponse.success(res, overview, 'Tables overview loaded.');
    } catch (err) {
      next(err);
    }
  }

  // Session details, invoice calculation, orders, and checkout eligibility check
  static async getSessionDetails(req, res, next) {
    try {
      const { sessionId } = req.params;
      const details = await SessionService.getSessionDetails(sessionId);
      return ApiResponse.success(res, details, 'Session details retrieved.');
    } catch (err) {
      next(err);
    }
  }

  // Record payment (CASH or VISA) and complete the session, freeing the table
  static async confirmPayment(req, res, next) {
    try {
      const { sessionId } = req.params;
      const { method, cashierNote } = req.body;
      const result = await SessionService.checkoutAndPaySession(sessionId, {
        method,
        cashierNote
      });

      SocketEvents.emitPaymentCompleted(result);
      return ApiResponse.success(res, result, `Payment confirmed via ${method}. Session completed.`);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = CashierController;
