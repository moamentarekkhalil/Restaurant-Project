const mongoose = require('mongoose');
const Order = require('../models/Order');
const TableSession = require('../models/TableSession');
const Table = require('../models/Table');
const Product = require('../models/Product');
const Category = require('../models/Category');
const { ApiResponse, AppError } = require('../utils/apiResponse');

class AdminController {
  /**
   * Comprehensive Dashboard Analytics & Financial Reporting
   */
  static async getDashboardStats(req, res, next) {
    try {
      // 1. Total Revenue & Payment Breakdown (From completed sessions and READY orders)
      const completedSessions = await TableSession.find({ status: 'COMPLETED' });
      const activeSessions = await TableSession.find({ status: 'ACTIVE' });

      let totalRevenue = 0;
      let cashTotal = 0;
      let cashCount = 0;
      let visaTotal = 0;
      let visaCount = 0;

      for (const s of completedSessions) {
        const amt = s.totalAmount || (s.payment ? s.payment.amount : 0) || 0;
        totalRevenue += amt;
        if (s.payment?.method === 'CASH') {
          cashTotal += amt;
          cashCount++;
        } else if (s.payment?.method === 'VISA') {
          visaTotal += amt;
          visaCount++;
        }
      }

      // 2. Order Status Breakdown
      const allOrders = await Order.find().sort({ createdAt: -1 });
      const ordersCount = allOrders.length;
      const readyOrders = allOrders.filter(o => o.status === 'READY');
      const cancelledOrders = allOrders.filter(o => o.status === 'CANCELLED');
      const inProgressOrders = allOrders.filter(o => o.status === 'IN_PROGRESS' || o.status === 'ACCEPTED');
      const submittedOrders = allOrders.filter(o => o.status === 'SUBMITTED');

      // 3. Average Order Value (AOV)
      const averageOrderValue = readyOrders.length > 0
        ? Math.round((readyOrders.reduce((acc, o) => acc + o.totalAmount, 0) / readyOrders.length) * 100) / 100
        : 0;

      // 4. Category & Product Sales Distribution
      const productSalesMap = {};
      const categorySalesMap = {};

      const categories = await Category.find();
      categories.forEach(c => {
        categorySalesMap[c._id.toString()] = {
          name: c.name,
          revenue: 0,
          quantity: 0
        };
      });

      for (const order of readyOrders) {
        for (const item of order.items) {
          if (item.itemDecisionStatus !== 'REMOVED_BY_CUSTOMER') {
            const pId = item.productId.toString();
            const itemRevenue = item.unitPrice * item.quantity;

            if (!productSalesMap[pId]) {
              productSalesMap[pId] = {
                productId: pId,
                name: item.productName,
                quantity: 0,
                revenue: 0
              };
            }
            productSalesMap[pId].quantity += item.quantity;
            productSalesMap[pId].revenue += itemRevenue;
          }
        }
      }

      // Populate category sales using products
      const allProducts = await Product.find();
      for (const p of allProducts) {
        const sales = productSalesMap[p._id.toString()];
        if (sales && p.categoryId) {
          const cId = p.categoryId.toString();
          if (categorySalesMap[cId]) {
            categorySalesMap[cId].revenue += sales.revenue;
            categorySalesMap[cId].quantity += sales.quantity;
          }
        }
      }

      const topProducts = Object.values(productSalesMap)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      const categoryDistribution = Object.values(categorySalesMap)
        .filter(c => c.quantity > 0 || c.revenue > 0);

      // If no sales yet, provide category structure with 0s for charts
      const displayCategories = categoryDistribution.length > 0 
        ? categoryDistribution 
        : categories.map(c => ({ name: c.name, revenue: 0, quantity: 0 }));

      // 5. Hourly Sales Chart (Grouped by hour of the day)
      const hourlyDistribution = Array.from({ length: 12 }, (_, i) => {
        const hour = i + 11; // 11 AM to 10 PM
        const label = `${hour > 12 ? hour - 12 : hour}:00 ${hour >= 12 ? 'PM' : 'AM'}`;
        return { hour, label, revenue: 0, ordersCount: 0 };
      });

      for (const o of readyOrders) {
        const h = new Date(o.createdAt).getHours();
        const found = hourlyDistribution.find(item => item.hour === h);
        if (found) {
          found.revenue += o.totalAmount;
          found.ordersCount++;
        }
      }

      // 6. Real-Time Tables Snapshot (4 Physical Tables)
      const tables = await Table.find().sort({ tableNumber: 1 });
      const tablesSnapshot = [];
      for (const t of tables) {
        let sessionData = null;
        if (t.currentSessionId) {
          const s = await TableSession.findById(t.currentSessionId);
          if (s && s.status === 'ACTIVE') {
            const sOrders = allOrders.filter(o => o.tableSessionId.toString() === s._id.toString());
            sessionData = {
              sessionId: s._id,
              startedAt: s.startedAt,
              ordersCount: sOrders.length,
              currentTotal: sOrders.filter(o => o.status === 'READY').reduce((acc, o) => acc + o.totalAmount, 0)
            };
          }
        }
        tablesSnapshot.push({
          tableId: t._id,
          tableNumber: t.tableNumber,
          qrToken: t.qrToken,
          isOccupied: !!sessionData,
          session: sessionData
        });
      }

      // 7. Recent Transactions & Closed Invoices
      const recentTransactions = completedSessions
        .sort((a, b) => new Date(b.closedAt) - new Date(a.closedAt))
        .slice(0, 8)
        .map(s => ({
          sessionId: s._id,
          tableNumber: s.tableNumber,
          amount: s.totalAmount,
          method: s.payment?.method || 'N/A',
          paidAt: s.payment?.paidAt || s.closedAt,
          note: s.payment?.cashierNote || ''
        }));

      return ApiResponse.success(res, {
        overview: {
          totalRevenue: Math.round(totalRevenue * 100) / 100,
          ordersCount,
          readyOrdersCount: readyOrders.length,
          cancelledOrdersCount: cancelledOrders.length,
          inProgressOrdersCount: inProgressOrders.length,
          submittedOrdersCount: submittedOrders.length,
          averageOrderValue,
          activeTablesCount: tablesSnapshot.filter(t => t.isOccupied).length,
          totalTables: tables.length
        },
        paymentStats: {
          cashTotal: Math.round(cashTotal * 100) / 100,
          cashCount,
          visaTotal: Math.round(visaTotal * 100) / 100,
          visaCount
        },
        topProducts,
        categoryDistribution: displayCategories,
        hourlyDistribution,
        tablesSnapshot,
        recentTransactions,
        categories: categories.map(c => ({ _id: c._id, name: c.name })),
        productsList: allProducts
      }, 'Admin dashboard metrics retrieved.');
    } catch (err) {
      next(err);
    }
  }

  /**
   * Toggle product stock availability
   */
  static async toggleProductAvailability(req, res, next) {
    try {
      const { productId } = req.params;
      const { isAvailable } = req.body;

      const product = await Product.findById(productId);
      if (!product) {
        throw new AppError('Product not found.', 404);
      }

      product.isAvailable = typeof isAvailable === 'boolean' ? isAvailable : !product.isAvailable;
      await product.save();

      return ApiResponse.success(res, product, `Product "${product.name}" is now ${product.isAvailable ? 'Available' : 'Out of Stock'}.`);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update product details, image URL, name, price, description
   */
  static async updateProduct(req, res, next) {
    try {
      const { productId } = req.params;
      const { image, name, basePrice, description, isAvailable, categoryId } = req.body;
      const updateData = {};
      if (categoryId !== undefined) updateData.categoryId = categoryId;
      if (image !== undefined) updateData.image = image;
      if (name !== undefined) updateData.name = name;
      if (basePrice !== undefined) updateData.basePrice = Number(basePrice);
      if (description !== undefined) updateData.description = description;
      if (isAvailable !== undefined) updateData.isAvailable = Boolean(isAvailable);

      const product = await Product.findByIdAndUpdate(productId, updateData, { new: true });
      if (!product) {
        throw new AppError('Product not found.', 404);
      }

      return ApiResponse.success(res, product, `Product "${product.name}" updated successfully.`);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Reload all menu categories and dishes from seedData.js
   */
  static async reloadMenuFromSeed(req, res, next) {
    try {
      const { seedDatabaseIfEmpty } = require('../seed/seedData');
      await seedDatabaseIfEmpty(true);
      return ApiResponse.success(res, null, 'Menu successfully reloaded and synced with seedData.js.');
    } catch (err) {
      next(err);
    }
  }

  /**
   * Create new product
   */
  static async createProduct(req, res, next) {
    try {
      const { categoryId, name, description, image, basePrice, variations, addOns, ingredients } = req.body;
      if (!categoryId || !mongoose.Types.ObjectId.isValid(categoryId) || !name || !name.trim() || basePrice === undefined || Number(basePrice) <= 0) {
        throw new AppError('Valid category, dish name, and positive base price are required.', 400);
      }

      const categoryExists = await Category.findById(categoryId);
      if (!categoryExists) {
        throw new AppError('Selected category does not exist.', 400);
      }

      const product = new Product({
        categoryId,
        name: name.trim(),
        description: description ? description.trim() : '',
        image: image && image.trim() ? image.trim() : 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500',
        basePrice: Number(basePrice),
        variations: Array.isArray(variations) ? variations : [],
        addOns: Array.isArray(addOns) ? addOns : [],
        ingredients: Array.isArray(ingredients) ? ingredients : [],
        isAvailable: true
      });

      await product.save();
      const populatedProduct = await Product.findById(product._id).populate('categoryId', 'name');
      return ApiResponse.success(res, populatedProduct, `Product "${product.name}" created successfully.`, 201);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Delete product permanently
   */
  static async deleteProduct(req, res, next) {
    try {
      const { productId } = req.params;
      const product = await Product.findByIdAndDelete(productId);
      if (!product) {
        throw new AppError('Product not found.', 404);
      }
      return ApiResponse.success(res, { deletedId: productId }, `Product "${product.name}" deleted successfully.`);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get all active categories
   */
  static async getCategories(req, res, next) {
    try {
      const categories = await Category.find({ isActive: true }).sort({ displayOrder: 1 });
      return ApiResponse.success(res, categories, 'Categories retrieved.');
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AdminController;
