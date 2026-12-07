const Product = require('../models/Product');
const { AppError } = require('../utils/apiResponse');

class PricingService {
  /**
   * Recalculates and validates prices for an array of incoming order items
   * Always queries the database Product to guarantee server-side truth.
   *
   * @param {Array} rawItems
   * @returns {Promise<{ validatedItems: Array, totalAmount: Number }>}
   */
  static async calculateOrderPrice(rawItems) {
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      throw new AppError('Order must contain at least one item.', 400);
    }

    const validatedItems = [];
    let orderTotal = 0;

    for (const item of rawItems) {
      if (!item.productId) {
        throw new AppError('Each item must specify a valid productId.', 400);
      }

      const product = await Product.findById(item.productId);
      if (!product) {
        throw new AppError(`Product with ID ${item.productId} was not found.`, 404);
      }

      if (!product.isAvailable) {
        throw new AppError(`Product "${product.name}" is currently unavailable.`, 400);
      }

      const quantity = parseInt(item.quantity, 10);
      if (isNaN(quantity) || quantity <= 0) {
        throw new AppError(`Invalid quantity for product "${product.name}".`, 400);
      }

      // 1. Base price
      let unitPrice = product.basePrice;

      // 2. Validate variation
      let selectedVariation = null;
      if (item.selectedVariation && item.selectedVariation.name) {
        const foundVar = product.variations.find(v => v.name === item.selectedVariation.name);
        if (!foundVar) {
          throw new AppError(`Invalid variation "${item.selectedVariation.name}" for "${product.name}".`, 400);
        }
        selectedVariation = {
          name: foundVar.name,
          priceAdjustment: foundVar.priceAdjustment || 0
        };
        unitPrice += selectedVariation.priceAdjustment;
      }

      // 3. Validate add-ons
      const selectedAddOns = [];
      if (Array.isArray(item.selectedAddOns)) {
        for (const addOn of item.selectedAddOns) {
          if (!addOn || !addOn.name) continue;
          const foundAddOn = product.addOns.find(a => a.name === addOn.name);
          if (!foundAddOn) {
            throw new AppError(`Invalid add-on "${addOn.name}" for "${product.name}".`, 400);
          }
          selectedAddOns.push({
            name: foundAddOn.name,
            price: foundAddOn.price || 0
          });
          unitPrice += (foundAddOn.price || 0);
        }
      }

      // 4. Validate removed ingredients
      const removedIngredients = [];
      if (Array.isArray(item.removedIngredients)) {
        for (const ingName of item.removedIngredients) {
          const foundIng = product.ingredients.find(i => i.name === ingName);
          if (foundIng && foundIng.isRemovable) {
            removedIngredients.push(foundIng.name);
          }
        }
      }

      // Subtotal for this item line
      const itemSubtotal = unitPrice * quantity;
      orderTotal += itemSubtotal;

      validatedItems.push({
        itemId: item.itemId || new (require('mongoose').Types.ObjectId)().toString(),
        productId: product._id,
        productName: product.name,
        productImage: product.image || '',
        unitPrice: Math.round(unitPrice * 100) / 100,
        quantity,
        selectedVariation,
        selectedAddOns,
        removedIngredients,
        specialInstructions: (item.specialInstructions || '').slice(0, 250),
        itemDecisionStatus: 'ACTIVE',
        unavailabilityReason: ''
      });
    }

    return {
      validatedItems,
      totalAmount: Math.round(orderTotal * 100) / 100
    };
  }
}

module.exports = PricingService;
