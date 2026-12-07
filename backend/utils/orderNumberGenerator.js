const Order = require('../models/Order');

async function generateOrderNumber() {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const countToday = await Order.countDocuments({
    createdAt: {
      $gte: new Date(new Date().setHours(0, 0, 0, 0)),
      $lte: new Date(new Date().setHours(23, 59, 59, 999))
    }
  });

  const nextSeq = (countToday + 1).toString().padStart(4, '0');
  return `ORD-${dateStr.slice(4)}-${nextSeq}`;
}

module.exports = { generateOrderNumber };
