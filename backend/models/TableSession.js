const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    method: {
      type: String,
      enum: ['CASH', 'VISA'],
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    paidAt: {
      type: Date,
      default: Date.now
    },
    cashierNote: {
      type: String,
      default: ''
    }
  },
  { _id: false }
);

const tableSessionSchema = new mongoose.Schema(
  {
    tableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Table',
      required: true,
      index: true
    },
    tableNumber: {
      type: Number,
      required: true
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'COMPLETED'],
      default: 'ACTIVE',
      index: true
    },
    totalAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    payment: {
      type: paymentSchema,
      default: null
    },
    startedAt: {
      type: Date,
      default: Date.now
    },
    closedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Guarantee only one active session per table at the DB level
tableSessionSchema.index(
  { tableId: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'ACTIVE' } }
);

module.exports = mongoose.model('TableSession', tableSessionSchema);
