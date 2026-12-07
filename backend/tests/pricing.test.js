const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../config/db');
const Category = require('../models/Category');
const Product = require('../models/Product');
const PricingService = require('../services/pricingService');

describe('Pricing Service - Server-Side Truth & Validation', () => {
  let testCategory;
  let testProduct;

  before(async () => {
    process.env.NODE_ENV = 'test';
    await connectDB();
    await Category.deleteMany({});
    await Product.deleteMany({});

    testCategory = await Category.create({ name: 'Test Cat', displayOrder: 1 });
    testProduct = await Product.create({
      categoryId: testCategory._id,
      name: 'Deluxe Pizza',
      basePrice: 100,
      variations: [
        { name: 'Small', priceAdjustment: 0 },
        { name: 'Large', priceAdjustment: 30 }
      ],
      addOns: [
        { name: 'Extra Cheese', price: 15 },
        { name: 'Mushroom', price: 10 }
      ],
      ingredients: [
        { name: 'Olives', isRemovable: true }
      ],
      isAvailable: true
    });
  });

  after(async () => {
    await disconnectDB();
  });

  test('Calculates base price accurately for quantity > 1', async () => {
    const rawItems = [
      {
        productId: testProduct._id.toString(),
        quantity: 2
      }
    ];

    const { validatedItems, totalAmount } = await PricingService.calculateOrderPrice(rawItems);
    assert.equal(validatedItems.length, 1);
    assert.equal(validatedItems[0].unitPrice, 100);
    assert.equal(validatedItems[0].quantity, 2);
    assert.equal(totalAmount, 200);
  });

  test('Applies variation price adjustment and add-ons correctly', async () => {
    const rawItems = [
      {
        productId: testProduct._id.toString(),
        quantity: 1,
        selectedVariation: { name: 'Large' },
        selectedAddOns: [{ name: 'Extra Cheese' }, { name: 'Mushroom' }],
        removedIngredients: ['Olives']
      }
    ];

    // Base (100) + Large (30) + Extra Cheese (15) + Mushroom (10) = 155
    const { validatedItems, totalAmount } = await PricingService.calculateOrderPrice(rawItems);
    assert.equal(validatedItems[0].unitPrice, 155);
    assert.equal(totalAmount, 155);
    assert.deepEqual(validatedItems[0].removedIngredients, ['Olives']);
  });

  test('Rejects unavailable products with clear error', async () => {
    const unavailableProduct = await Product.create({
      categoryId: testCategory._id,
      name: 'Sold Out Item',
      basePrice: 50,
      isAvailable: false
    });

    await assert.rejects(
      async () => {
        await PricingService.calculateOrderPrice([{ productId: unavailableProduct._id.toString(), quantity: 1 }]);
      },
      { message: /is currently unavailable/ }
    );
  });

  test('Ignores client-provided manipulated prices and forces database prices', async () => {
    const hackedPayload = [
      {
        productId: testProduct._id.toString(),
        quantity: 1,
        unitPrice: 0.01 // Attacker tries to pay 1 cent
      }
    ];

    const { validatedItems, totalAmount } = await PricingService.calculateOrderPrice(hackedPayload);
    assert.equal(validatedItems[0].unitPrice, 100);
    assert.equal(totalAmount, 100);
  });
});
