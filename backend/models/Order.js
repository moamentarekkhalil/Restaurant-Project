const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    itemId: {
      type: String,
      required: true
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    productName: {
      type: String,
      required: true
    },
    productImage: {
      type: String,
      default: ''
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    selectedVariation: {
      name: { type: String, default: null },
      priceAdjustment: { type: Number, default: 0 }
    },
    selectedAddOns: [
      {
        name: { type: String, required: true },
        price: { type: Number, default: 0 }
      }
    ],
    removedIngredients: [{ type: String }],
    specialInstructions: {
      type: String,
      default: '',
      maxlength: 250
    },
    itemDecisionStatus: {
      type: String,
      enum: [
        'ACTIVE',
        'UNAVAILABLE_AWAITING_DECISION',
        'REMOVED_BY_CUSTOMER',
        'REPLACED_AWAITING_CONFIRMATION',
        'RESOLVED'
      ],
      default: 'ACTIVE'
    },
    unavailabilityReason: {
      type: String,
      default: ''
    },
    replacementOffer: {
      productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      productName: { type: String },
      unitPrice: { type: Number },
      variation: { type: Object },
      addOns: [{ type: Object }]
    }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    tableSessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TableSession',
      required: true,
      index: true
    },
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
      enum: ['SUBMITTED', 'ACCEPTED', 'IN_PROGRESS', 'READY', 'CANCELLED'],
      default: 'SUBMITTED',
      index: true
    },
    idempotencyKey: {
      type: String,
      sparse: true,
      index: true
    },
    items: [orderItemSchema],
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },
    submittedAt: {
      type: Date,
      default: Date.now
    },
    acceptedAt: {
      type: Date,
      default: null
    },
    startedAt: {
      type: Date,
      default: null
    },
    readyAt: {
      type: Date,
      default: null
    },
    cancelledAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Order', orderSchema);
