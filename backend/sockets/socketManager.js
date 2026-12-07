let ioInstance = null;

function initSocket(io) {
  ioInstance = io;

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    // Join room for specific table session
    socket.on('join-session', (sessionId) => {
      if (sessionId) {
        socket.join(`session_${sessionId}`);
        console.log(`[Socket.IO] ${socket.id} joined room session_${sessionId}`);
      }
    });

    // Leave room for specific table session
    socket.on('leave-session', (sessionId) => {
      if (sessionId) {
        socket.leave(`session_${sessionId}`);
        console.log(`[Socket.IO] ${socket.id} left room session_${sessionId}`);
      }
    });

    // Kitchen display joins dedicated kitchen room
    socket.on('join-kitchen', () => {
      socket.join('kitchen');
      console.log(`[Socket.IO] ${socket.id} joined room kitchen`);
    });

    // Cashier interface joins dedicated cashier room
    socket.on('join-cashier', () => {
      socket.join('cashier');
      console.log(`[Socket.IO] ${socket.id} joined room cashier`);
    });

    // Admin dashboard joins dedicated admin room
    socket.on('join-admin', () => {
      socket.join('admin');
      console.log(`[Socket.IO] ${socket.id} joined room admin`);
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });
}

function getIO() {
  if (!ioInstance) {
    throw new Error('Socket.IO has not been initialized yet.');
  }
  return ioInstance;
}

// Broadcasting helper methods
const SocketEvents = {
  // Kitchen and Cashier get new orders
  emitNewOrder(order) {
    if (!ioInstance) return;
    ioInstance.to('kitchen').emit('new-order', order);
    ioInstance.to('cashier').emit('new-order', order);
    ioInstance.to(`session_${order.tableSessionId}`).emit('order-created', order);
  },

  // Order status changes (ACCEPTED, IN_PROGRESS, READY, CANCELLED)
  emitOrderStatusUpdated(order) {
    if (!ioInstance) return;
    ioInstance.to('kitchen').emit('order-status-updated', order);
    ioInstance.to('cashier').emit('order-status-updated', order);
    ioInstance.to(`session_${order.tableSessionId}`).emit('order-status-updated', order);
  },

  // Order modified by customer
  emitOrderModified(order) {
    if (!ioInstance) return;
    ioInstance.to('kitchen').emit('order-modified', order);
    ioInstance.to('cashier').emit('order-modified', order);
    ioInstance.to(`session_${order.tableSessionId}`).emit('order-modified', order);
  },

  // Order cancelled
  emitOrderCancelled(order) {
    if (!ioInstance) return;
    ioInstance.to('kitchen').emit('order-cancelled', order);
    ioInstance.to('cashier').emit('order-cancelled', order);
    ioInstance.to(`session_${order.tableSessionId}`).emit('order-cancelled', order);
  },

  // Item flagged unavailable
  emitItemUnavailable(orderId, sessionId, affectedItem) {
    if (!ioInstance) return;
    ioInstance.to(`session_${sessionId}`).emit('item-unavailable', { orderId, affectedItem });
    ioInstance.to('kitchen').emit('item-unavailable', { orderId, affectedItem });
    ioInstance.to('cashier').emit('item-unavailable', { orderId, affectedItem });
  },

  // Item decision resolved (replaced or removed)
  emitItemDecisionResolved(orderId, sessionId, resolvedItem, order) {
    if (!ioInstance) return;
    ioInstance.to(`session_${sessionId}`).emit('item-decision-resolved', { orderId, resolvedItem, order });
    ioInstance.to('kitchen').emit('item-decision-resolved', { orderId, resolvedItem, order });
    ioInstance.to('cashier').emit('item-decision-resolved', { orderId, resolvedItem, order });
  },

  // New session started or completed
  emitSessionUpdated(session) {
    if (!ioInstance) return;
    ioInstance.to('cashier').emit('session-updated', session);
  },

  // Payment completed, session closed, table freed
  emitPaymentCompleted(data) {
    if (!ioInstance) return;
    ioInstance.to('cashier').emit('payment-completed', data);
    ioInstance.to(`session_${data.session._id}`).emit('session-closed', data);
  },

  // Admin access request submitted / approved / rejected
  emitAdminAccessUpdated(data) {
    if (!ioInstance) return;
    ioInstance.to('admin').emit('admin-access-updated', data);
  }
};

module.exports = { initSocket, getIO, SocketEvents };
