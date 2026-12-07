const mongoose = require('mongoose');
const Table = require('../models/Table');
const TableSession = require('../models/TableSession');
const Order = require('../models/Order');
const Category = require('../models/Category');
const Product = require('../models/Product');
const AdminUser = require('../models/AdminUser');
const env = require('../config/env');
const { hashPassword } = require('../utils/authToken');

const SEED_TABLES = [
  { tableNumber: 1, qrToken: 'tbl-token-table-1', isActive: true },
  { tableNumber: 2, qrToken: 'tbl-token-table-2', isActive: true },
  { tableNumber: 3, qrToken: 'tbl-token-table-3', isActive: true },
  { tableNumber: 4, qrToken: 'tbl-token-table-4', isActive: true }
];

const SEED_CATEGORIES = [
  { name: 'Pizza', image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&auto=format&fit=crop&q=60', displayOrder: 1 },
  { name: 'Burger', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=60', displayOrder: 2 },
  { name: 'Fried Chicken', image: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=500&auto=format&fit=crop&q=60', displayOrder: 3 },
  { name: 'Casseroles', image: 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=500&auto=format&fit=crop&q=60', displayOrder: 4 },
  { name: 'Appetizers', image: 'https://images.unsplash.com/photo-1576107232684-1279f3908594?w=500&auto=format&fit=crop&q=60', displayOrder: 5 },
  { name: 'Sauce', image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&auto=format&fit=crop&q=60', displayOrder: 6 },
  { name: 'Shawarma', image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=500&auto=format&fit=crop&q=60', displayOrder: 7 },
  { name: 'Grills', image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=500&auto=format&fit=crop&q=60', displayOrder: 8 },
  { name: 'Drinks', image: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=500&auto=format&fit=crop&q=60', displayOrder: 9 }
];

async function ensurePrimaryAdmin() {
  const existingPrimary = await AdminUser.findOne({ role: 'PRIMARY_ADMIN' });
  if (!existingPrimary) {
    const email = String(env.PRIMARY_ADMIN_EMAIL || 'admin@robobite.com').trim().toLowerCase();
    const password = env.PRIMARY_ADMIN_PASSWORD || 'RoboBite@2026';
    const name = env.PRIMARY_ADMIN_NAME || 'Primary Admin';

    const existingByEmail = await AdminUser.findOne({ email });
    if (existingByEmail) {
      existingByEmail.role = 'PRIMARY_ADMIN';
      existingByEmail.status = 'APPROVED';
      await existingByEmail.save();
    } else {
      await AdminUser.create({
        name,
        email,
        passwordHash: hashPassword(password),
        role: 'PRIMARY_ADMIN',
        status: 'APPROVED',
        note: 'Initial Primary Admin account'
      });
    }
    console.log(`[Seed] Primary Admin ensured: ${email}`);
  }

  // Ensure starter Kitchen Chef account exists
  const existingChef = await AdminUser.findOne({ role: 'CHEF' });
  if (!existingChef) {
    const chefEmail = String(env.DEFAULT_CHEF_EMAIL || 'chef@robobite.com').trim().toLowerCase();
    const chefByEmail = await AdminUser.findOne({ email: chefEmail });
    if (!chefByEmail) {
      await AdminUser.create({
        name: 'Head Chef',
        email: chefEmail,
        passwordHash: hashPassword(env.DEFAULT_CHEF_PASSWORD || 'Chef@2026'),
        role: 'CHEF',
        status: 'APPROVED',
        note: 'Initial Kitchen Chef account'
      });
      console.log(`[Seed] Starter Kitchen Chef ensured: ${chefEmail}`);
    }
  }

  // Ensure starter Cashier account exists
  const existingCashier = await AdminUser.findOne({ role: 'CASHIER' });
  if (!existingCashier) {
    const cashierEmail = String(env.DEFAULT_CASHIER_EMAIL || 'cashier@robobite.com').trim().toLowerCase();
    const cashierByEmail = await AdminUser.findOne({ email: cashierEmail });
    if (!cashierByEmail) {
      await AdminUser.create({
        name: 'Main Cashier',
        email: cashierEmail,
        passwordHash: hashPassword(env.DEFAULT_CASHIER_PASSWORD || 'Cashier@2026'),
        role: 'CASHIER',
        status: 'APPROVED',
        note: 'Initial Cashier account'
      });
      console.log(`[Seed] Starter Cashier ensured: ${cashierEmail}`);
    }
  }
}

async function seedDatabaseIfEmpty(forceReload = false) {
  await ensurePrimaryAdmin();

  for (const t of SEED_TABLES) {
    await Table.findOneAndUpdate(
      { tableNumber: t.tableNumber },
      { tableNumber: t.tableNumber, qrToken: t.qrToken, isActive: true },
      { upsert: true, new: true }
    );
  }

  // Check if new categories like Burger or Appetizers exist
  const burgerCategory = await Category.findOne({ name: 'Burger' });
  const appetizersCategory = await Category.findOne({ name: 'Appetizers' });

  if (forceReload || !burgerCategory || !appetizersCategory) {
    console.log('[Seed] Updating and organizing categories and dishes to match new menu structure...');
    await Category.deleteMany({});
    await Product.deleteMany({});

    const insertedCategories = await Category.insertMany(SEED_CATEGORIES);
    const catMap = {};
    insertedCategories.forEach(c => { catMap[c.name] = c._id; });

    const products = [
      // ==========================================
      // 1. Pizza (8 items)
      // ==========================================
      {
        categoryId: catMap['Pizza'],
        name: 'Vegetables Pizza',
        description: 'Artisanal Italian crust topped with bell peppers, black olives, sweet corn, fresh mushrooms, and mozzarella.',
        image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=500&auto=format&fit=crop&q=60',
        basePrice: 110,
        variations: [
          { name: 'Medium (10")', priceAdjustment: 0 },
          { name: 'Large (13")', priceAdjustment: 45 }
        ],
        addOns: [
          { name: 'Stuffed Crust', price: 30 },
          { name: 'Extra Mozzarella', price: 25 },
          { name: 'Jalapeño Slices', price: 15 }
        ],
        ingredients: [
          { name: 'Bell Peppers', isRemovable: true },
          { name: 'Black Olives', isRemovable: true },
          { name: 'Mushrooms', isRemovable: true },
          { name: 'Sweet Corn', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Pizza'],
        name: 'Margherita Pizza',
        description: 'Classic Neapolitan pizza with rich San Marzano tomato sauce, fresh mozzarella cheese, and fragrant basil.',
        image: 'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=500&auto=format&fit=crop&q=60',
        basePrice: 100,
        variations: [
          { name: 'Medium (10")', priceAdjustment: 0 },
          { name: 'Large (13")', priceAdjustment: 40 }
        ],
        addOns: [
          { name: 'Stuffed Crust', price: 30 },
          { name: 'Extra Mozzarella', price: 25 },
          { name: 'Fresh Mushrooms', price: 20 }
        ],
        ingredients: [
          { name: 'Oregano', isRemovable: true },
          { name: 'Basil Leaves', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Pizza'],
        name: 'Chicken Ranch Pizza',
        description: 'Tender grilled chicken chunks, fresh mushrooms, mozzarella, and a signature creamy buttermilk ranch swirl.',
        image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&auto=format&fit=crop&q=60',
        basePrice: 145,
        variations: [
          { name: 'Medium (10")', priceAdjustment: 0 },
          { name: 'Large (13")', priceAdjustment: 55 }
        ],
        addOns: [
          { name: 'Stuffed Crust', price: 30 },
          { name: 'Extra Ranch Drizzle', price: 15 },
          { name: 'Extra Mozzarella', price: 25 }
        ],
        ingredients: [
          { name: 'Mushrooms', isRemovable: true },
          { name: 'Bell Peppers', isRemovable: true },
          { name: 'Ranch Sauce', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Pizza'],
        name: 'Double Pepperoni Pizza',
        description: 'Loaded with double layers of crisp beef pepperoni, mozzarella cheese, and traditional herb tomato sauce.',
        image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=500&auto=format&fit=crop&q=60',
        basePrice: 140,
        variations: [
          { name: 'Medium (10")', priceAdjustment: 0 },
          { name: 'Large (13")', priceAdjustment: 55 }
        ],
        addOns: [
          { name: 'Stuffed Crust', price: 30 },
          { name: 'Extra Pepperoni', price: 30 },
          { name: 'Hot Chili Flakes', price: 10 }
        ],
        ingredients: [
          { name: 'Black Olives', isRemovable: true },
          { name: 'Oregano', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Pizza'],
        name: 'Pastrami Pizza',
        description: 'Authentic Egyptian style with cured Alexandria pastrami slices, tomatoes, green peppers, and melted mozzarella.',
        image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&auto=format&fit=crop&q=60',
        basePrice: 150,
        variations: [
          { name: 'Medium (10")', priceAdjustment: 0 },
          { name: 'Large (13")', priceAdjustment: 60 }
        ],
        addOns: [
          { name: 'Stuffed Crust', price: 30 },
          { name: 'Extra Pastrami', price: 35 },
          { name: 'Extra Mozzarella', price: 25 }
        ],
        ingredients: [
          { name: 'Bell Peppers', isRemovable: true },
          { name: 'Diced Tomatoes', isRemovable: true },
          { name: 'Olives', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Pizza'],
        name: 'Smoky Burger Pizza',
        description: 'Ground Angus beef burger bites, caramelized onions, melted cheddar & mozzarella with smoky barbecue sauce.',
        image: 'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=500&auto=format&fit=crop&q=60',
        basePrice: 155,
        variations: [
          { name: 'Medium (10")', priceAdjustment: 0 },
          { name: 'Large (13")', priceAdjustment: 60 }
        ],
        addOns: [
          { name: 'Stuffed Crust', price: 30 },
          { name: 'Bacon Bits', price: 25 },
          { name: 'Extra Cheddar', price: 20 }
        ],
        ingredients: [
          { name: 'Caramelized Onions', isRemovable: true },
          { name: 'Pickle Relish', isRemovable: true },
          { name: 'BBQ Drizzle', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Pizza'],
        name: 'Smoked Pizza',
        description: 'Savory combination of smoked turkey, smoked beef salami, mozzarella cheese, and gentle smoky tomato glaze.',
        image: 'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=500&auto=format&fit=crop&q=60',
        basePrice: 150,
        variations: [
          { name: 'Medium (10")', priceAdjustment: 0 },
          { name: 'Large (13")', priceAdjustment: 55 }
        ],
        addOns: [
          { name: 'Stuffed Crust', price: 30 },
          { name: 'Extra Smoked Turkey', price: 25 },
          { name: 'Mushrooms', price: 20 }
        ],
        ingredients: [
          { name: 'Red Onions', isRemovable: true },
          { name: 'Bell Peppers', isRemovable: true },
          { name: 'Oregano', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Pizza'],
        name: 'Sea Ranch Pizza',
        description: 'Succulent shrimp and tender calamari with mozzarella, bell peppers, dill, and rich garlic-ranch sauce.',
        image: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=500&auto=format&fit=crop&q=60',
        basePrice: 175,
        variations: [
          { name: 'Medium (10")', priceAdjustment: 0 },
          { name: 'Large (13")', priceAdjustment: 70 }
        ],
        addOns: [
          { name: 'Stuffed Crust', price: 30 },
          { name: 'Extra Shrimp', price: 40 },
          { name: 'Extra Mozzarella', price: 25 }
        ],
        ingredients: [
          { name: 'Bell Peppers', isRemovable: true },
          { name: 'Black Olives', isRemovable: true },
          { name: 'Ranch Sauce', isRemovable: true }
        ],
        isAvailable: true
      },

      // ==========================================
      // 2. Burger (4 items - Spicy Zinger moved here!)
      // ==========================================
      {
        categoryId: catMap['Burger'],
        name: 'Classic Chicken Burger',
        description: 'Crispy golden fried chicken breast with crisp iceberg lettuce, sliced tomatoes, pickled cucumbers, and classic mayo in a toasted brioche bun.',
        image: 'https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?w=500&auto=format&fit=crop&q=60',
        basePrice: 90,
        variations: [
          { name: 'Single Fillet', priceAdjustment: 0 },
          { name: 'Double Fillet', priceAdjustment: 40 }
        ],
        addOns: [
          { name: 'Melted Cheddar', price: 20 },
          { name: 'Beef Bacon', price: 25 },
          { name: 'Onion Rings Inside', price: 15 }
        ],
        ingredients: [
          { name: 'Lettuce', isRemovable: true },
          { name: 'Tomatoes', isRemovable: true },
          { name: 'Pickles', isRemovable: true },
          { name: 'Mayo', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Burger'],
        name: 'Classic Beef Burger',
        description: 'Pure grilled Angus beef patty topped with melted cheddar, lettuce, fresh red onions, ripe tomatoes, and secret burger sauce.',
        image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=60',
        basePrice: 110,
        variations: [
          { name: 'Single Patty (150g)', priceAdjustment: 0 },
          { name: 'Double Patty (300g)', priceAdjustment: 55 }
        ],
        addOns: [
          { name: 'Extra Melted Cheddar', price: 20 },
          { name: 'Smoked Beef Bacon', price: 25 },
          { name: 'Fried Egg', price: 15 }
        ],
        ingredients: [
          { name: 'Lettuce', isRemovable: true },
          { name: 'Red Onions', isRemovable: true },
          { name: 'Pickles', isRemovable: true },
          { name: 'Burger Sauce', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Burger'],
        name: 'Smash Burger',
        description: 'Double thin smashed beef patties with crispy seared edges, double American cheese, caramelized onions, and house smash sauce.',
        image: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=500&auto=format&fit=crop&q=60',
        basePrice: 125,
        variations: [
          { name: 'Double Smash (2x 100g)', priceAdjustment: 0 },
          { name: 'Triple Smash (3x 100g)', priceAdjustment: 50 }
        ],
        addOns: [
          { name: 'Extra Cheese Slice', price: 15 },
          { name: 'Jalapeño Relish', price: 15 },
          { name: 'Sautéed Mushrooms', price: 20 }
        ],
        ingredients: [
          { name: 'Caramelized Onions', isRemovable: true },
          { name: 'Pickles', isRemovable: true },
          { name: 'Smash Sauce', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Burger'],
        name: 'Spicy Zinger Supreme Burger',
        description: 'Double crunchy spicy chicken breast fillet with smoked turkey breast, melted cheddar sauce, and fiery zinger sauce.',
        image: 'https://images.unsplash.com/photo-1615557960916-5f4791effe9d?w=500&auto=format&fit=crop&q=60',
        basePrice: 105,
        variations: [
          { name: 'Single Fillet', priceAdjustment: 0 },
          { name: 'Double Fillet', priceAdjustment: 40 }
        ],
        addOns: [
          { name: 'Extra Cheddar Sauce', price: 20 },
          { name: 'Beef Bacon Strips', price: 25 },
          { name: 'Jalapeño Poppers', price: 20 }
        ],
        ingredients: [
          { name: 'Lettuce', isRemovable: true },
          { name: 'Pickles', isRemovable: true },
          { name: 'Jalapeños', isRemovable: true },
          { name: 'Spicy Zinger Mayo', isRemovable: true }
        ],
        isAvailable: true
      },

      // ==========================================
      // 3. Fried Chicken (6 items: Broast + 5 new items)
      // ==========================================
      {
        categoryId: catMap['Fried Chicken'],
        name: 'Crispy Broast Meal',
        description: 'Traditional golden broasted fried chicken pieces served with creamy coleslaw, golden fries, warm bun, and garlic toum.',
        image: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=500&auto=format&fit=crop&q=60',
        basePrice: 125,
        variations: [
          { name: '4 Pieces', priceAdjustment: 0 },
          { name: '8 Pieces', priceAdjustment: 95 },
          { name: '12 Pieces', priceAdjustment: 175 }
        ],
        addOns: [
          { name: 'Extra Garlic Dip', price: 15 },
          { name: 'Cheese Sauce Cup', price: 20 },
          { name: 'Spicy Dip', price: 15 }
        ],
        ingredients: [
          { name: 'Coleslaw', isRemovable: true },
          { name: 'French Fries', isRemovable: true },
          { name: 'Garlic Sauce', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Fried Chicken'],
        name: 'Golden Chicken Strips (Tenders)',
        description: '5 pieces of tender chicken breast strips breaded in crispy spiced coating, served with fries and sweet honey-mustard dip.',
        image: 'https://images.unsplash.com/photo-1562967914-608f82629710?w=500&auto=format&fit=crop&q=60',
        basePrice: 95,
        variations: [
          { name: '5 Strips Meal', priceAdjustment: 0 },
          { name: '8 Strips Meal', priceAdjustment: 45 }
        ],
        addOns: [
          { name: 'Honey Mustard Dip', price: 15 },
          { name: 'Cheddar Dip', price: 20 },
          { name: 'Ranch Dip', price: 15 }
        ],
        ingredients: [
          { name: 'Fries', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Fried Chicken'],
        name: 'Crispy Hot Buffalo Wings',
        description: '8 pieces of golden crispy chicken wings tossed in fiery sweet & tangy red buffalo sauce, with ranch dipping sauce.',
        image: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=500&auto=format&fit=crop&q=60',
        basePrice: 85,
        variations: [
          { name: '8 Wings', priceAdjustment: 0 },
          { name: '12 Wings', priceAdjustment: 35 }
        ],
        addOns: [
          { name: 'Extra Ranch Dip', price: 15 },
          { name: 'Buff Sauce', price: 15 }
        ],
        ingredients: [
          { name: 'Buffalo Sauce Glaze', isRemovable: false }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Fried Chicken'],
        name: 'Fried Chicken Family Bucket',
        description: '12 crispy fried chicken pieces with large French fries, 3 coleslaw salads, 4 fresh buns, and 3 dips.',
        image: 'https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?w=500&auto=format&fit=crop&q=60',
        basePrice: 320,
        variations: [
          { name: '12 Pieces Bucket', priceAdjustment: 0 },
          { name: '16 Pieces Mega Bucket', priceAdjustment: 90 }
        ],
        addOns: [
          { name: 'Extra Large Fries', price: 30 },
          { name: 'Extra Coleslaw Large', price: 25 },
          { name: 'Cheddar Sauce Tub', price: 30 }
        ],
        ingredients: [
          { name: 'Coleslaw', isRemovable: true },
          { name: 'Fries', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Fried Chicken'],
        name: 'Boneless Chicken Bites (Popcorn)',
        description: 'Bite-sized crunchy chicken breast nuggets seasoned with special spices, served with warm cheddar dip and fries.',
        image: 'https://images.unsplash.com/photo-1585325701165-351af916e581?w=500&auto=format&fit=crop&q=60',
        basePrice: 75,
        variations: [
          { name: 'Regular Box', priceAdjustment: 0 },
          { name: 'Large Box', priceAdjustment: 30 }
        ],
        addOns: [
          { name: 'Melted Cheddar', price: 20 },
          { name: 'BBQ Dip', price: 15 }
        ],
        ingredients: [],
        isAvailable: true
      },
      {
        categoryId: catMap['Fried Chicken'],
        name: 'Nashville Hot Chicken Platter',
        description: 'Crispy fried chicken breast dipped in fiery Nashville cayenne chili oil, served over buttered toast with pickles and fries.',
        image: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=500&auto=format&fit=crop&q=60',
        basePrice: 115,
        variations: [
          { name: 'Medium Heat', priceAdjustment: 0 },
          { name: 'Extra Fiery Hot', priceAdjustment: 0 }
        ],
        addOns: [
          { name: 'Extra Pickles', price: 10 },
          { name: 'Ranch Dip', price: 15 }
        ],
        ingredients: [
          { name: 'Pickles', isRemovable: true },
          { name: 'Toast', isRemovable: true }
        ],
        isAvailable: true
      },

      // ==========================================
      // 4. Casseroles
      // ==========================================
      {
        categoryId: catMap['Casseroles'],
        name: 'Egyptian Beef Tagine (Tagen Lahma)',
        description: 'Slow-cooked braised tender beef shank cubes with sweet caramelized onions in rich brown meat glaze, served with Egyptian baladi bread.',
        image: 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=500&auto=format&fit=crop&q=60',
        basePrice: 185,
        variations: [
          { name: 'Regular Portion', priceAdjustment: 0 },
          { name: 'Double Meat Portion', priceAdjustment: 95 }
        ],
        addOns: [
          { name: 'Side Basmati Rice', price: 25 },
          { name: 'Baladi Bread (2 pcs)', price: 10 }
        ],
        ingredients: [
          { name: 'Caramelized Onions', isRemovable: false },
          { name: 'Nutmeg Spice', isRemovable: true },
          { name: 'Chili Pepper', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Casseroles'],
        name: 'Creamy Chicken Penne Casserole (Negresco)',
        description: 'Baked pasta gratin with shredded chicken breast, sautéed mushrooms, rich creamy béchamel, and golden mozzarella crust.',
        image: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=500&auto=format&fit=crop&q=60',
        basePrice: 140,
        variations: [
          { name: 'Standard Bowl', priceAdjustment: 0 },
          { name: 'Family Gratin Bowl', priceAdjustment: 75 }
        ],
        addOns: [
          { name: 'Extra Mozzarella Crust', price: 25 },
          { name: 'Sautéed Mushrooms', price: 20 }
        ],
        ingredients: [
          { name: 'Nutmeg', isRemovable: true },
          { name: 'Parsley Garnish', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Casseroles'],
        name: 'Moussaka Casserole with Minced Meat',
        description: 'Layers of roasted eggplant and bell peppers simmered with spiced minced beef in a fragrant garlic-tomato reduction, baked to perfection.',
        image: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=500&auto=format&fit=crop&q=60',
        basePrice: 130,
        variations: [
          { name: 'Standard Tagine', priceAdjustment: 0 },
          { name: 'Melted Mozzarella Topping', priceAdjustment: 25 }
        ],
        addOns: [
          { name: 'Hot Baladi Bread (2 pcs)', price: 10 },
          { name: 'White Rice', price: 20 }
        ],
        ingredients: [
          { name: 'Garlic', isRemovable: false },
          { name: 'Chili Pepper', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Casseroles'],
        name: 'Oxtail Tagine with Orzo',
        description: 'Tender braised oxtail chunks slow-baked with toasted orzo pasta, aromatic spices, and caramelized onion marrow broth.',
        image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&auto=format&fit=crop&q=60',
        basePrice: 220,
        variations: [
          { name: 'Clay Pot Portion', priceAdjustment: 0 },
          { name: 'Extra Oxtail Meat', priceAdjustment: 110 }
        ],
        addOns: [
          { name: 'Green Salad', price: 15 },
          { name: 'Pickles', price: 10 }
        ],
        ingredients: [
          { name: 'Cardamom & Cloves', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Casseroles'],
        name: 'Okra with Lamb Tagine',
        description: 'Fresh baby okra simmered with tender lamb cubes in rich spiced tomato sauce and fresh garlic-coriander ta’shaa.',
        image: 'https://images.unsplash.com/photo-1574484284002-952d92456975?w=500&auto=format&fit=crop&q=60',
        basePrice: 195,
        variations: [
          { name: 'Single Tagine', priceAdjustment: 0 },
          { name: 'Double Lamb Portion', priceAdjustment: 95 }
        ],
        addOns: [
          { name: 'Vermicelli Rice', price: 20 },
          { name: 'Pickled Eggplant', price: 15 }
        ],
        ingredients: [
          { name: 'Garlic Ta’shaa', isRemovable: false },
          { name: 'Fresh Lemon Wedge', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Casseroles'],
        name: 'Alexandrian Sausage & Cheese Tagine',
        description: 'Sautéed spiced oriental Alexandrian sausage with tomatoes and bell peppers, smothered in golden bubbly melted mozzarella.',
        image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500&auto=format&fit=crop&q=60',
        basePrice: 150,
        variations: [
          { name: 'Clay Pot Portion', priceAdjustment: 0 },
          { name: 'Double Cheese Crust', priceAdjustment: 30 }
        ],
        addOns: [
          { name: 'Hot Baladi Bread', price: 10 },
          { name: 'Tahini Dip', price: 15 }
        ],
        ingredients: [
          { name: 'Bell Peppers', isRemovable: true },
          { name: 'Sliced Onions', isRemovable: true }
        ],
        isAvailable: true
      },

      // ==========================================
      // 5. Appetizers (6 items)
      // ==========================================
      {
        categoryId: catMap['Appetizers'],
        name: 'Coleslaw',
        description: 'Crisp shredded white cabbage and carrots tossed in sweet and creamy signature mayonnaise dressing.',
        image: 'https://images.unsplash.com/photo-1625944230945-1b7dd3b949ab?w=500&auto=format&fit=crop&q=60',
        basePrice: 30,
        variations: [
          { name: 'Regular Cup', priceAdjustment: 0 },
          { name: 'Large Cup', priceAdjustment: 15 }
        ],
        addOns: [],
        ingredients: [],
        isAvailable: true
      },
      {
        categoryId: catMap['Appetizers'],
        name: 'Onion Ring',
        description: '8 pieces of crispy beer-battered golden onion rings, served with signature dipping sauce.',
        image: 'https://images.unsplash.com/photo-1541544741938-0af808871cc0?w=500&auto=format&fit=crop&q=60',
        basePrice: 45,
        variations: [
          { name: '8 Rings', priceAdjustment: 0 },
          { name: '14 Rings (Sharing)', priceAdjustment: 30 }
        ],
        addOns: [
          { name: 'Ranch Dip', price: 15 },
          { name: 'BBQ Dip', price: 15 }
        ],
        ingredients: [],
        isAvailable: true
      },
      {
        categoryId: catMap['Appetizers'],
        name: 'French Fries',
        description: 'Classic crisp golden potato french fries seasoned with sea salt.',
        image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&auto=format&fit=crop&q=60',
        basePrice: 35,
        variations: [
          { name: 'Medium Box', priceAdjustment: 0 },
          { name: 'Large Box', priceAdjustment: 15 }
        ],
        addOns: [
          { name: 'Cheddar Dip', price: 20 },
          { name: 'Spicy Seasoning', price: 5 }
        ],
        ingredients: [],
        isAvailable: true
      },
      {
        categoryId: catMap['Appetizers'],
        name: 'Cheesy Fries',
        description: 'Loaded golden fries smothered in warm velvety melted cheddar cheese sauce and jalapeño slices.',
        image: 'https://images.unsplash.com/photo-1585109649139-366815a0d713?w=500&auto=format&fit=crop&q=60',
        basePrice: 60,
        variations: [
          { name: 'Regular Box', priceAdjustment: 0 },
          { name: 'Large Loaded Box', priceAdjustment: 25 }
        ],
        addOns: [
          { name: 'Bacon Bits', price: 20 },
          { name: 'Extra Jalapeños', price: 10 }
        ],
        ingredients: [
          { name: 'Jalapeños', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Appetizers'],
        name: 'Curly Fries',
        description: 'Golden spiral-cut seasoned potato fries with aromatic smoked paprika and garlic crust.',
        image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&auto=format&fit=crop&q=60',
        basePrice: 50,
        variations: [
          { name: 'Medium Box', priceAdjustment: 0 },
          { name: 'Large Box', priceAdjustment: 20 }
        ],
        addOns: [
          { name: 'Cheddar Dip', price: 20 },
          { name: 'Ranch Dip', price: 15 }
        ],
        ingredients: [],
        isAvailable: true
      },
      {
        categoryId: catMap['Appetizers'],
        name: 'Mozzarella Sticks',
        description: '5 pieces of golden breaded mozzarella sticks with a stretchy gooey melted cheese core, served with marinara dip.',
        image: 'https://images.unsplash.com/photo-1531749668029-2db88e4276c7?w=500&auto=format&fit=crop&q=60',
        basePrice: 65,
        variations: [
          { name: '5 Sticks', priceAdjustment: 0 },
          { name: '8 Sticks', priceAdjustment: 35 }
        ],
        addOns: [
          { name: 'Marinara Dip', price: 15 },
          { name: 'Ranch Dip', price: 15 }
        ],
        ingredients: [],
        isAvailable: true
      },

      // ==========================================
      // 6. Sauce (5 items)
      // ==========================================
      {
        categoryId: catMap['Sauce'],
        name: 'Buff Sauce',
        description: 'Spicy, tangy signature red buffalo dipping sauce with butter and cayenne pepper.',
        image: 'https://images.unsplash.com/photo-1582169296194-e4d644c48063?w=500&auto=format&fit=crop&q=60',
        basePrice: 15,
        variations: [],
        addOns: [],
        ingredients: [],
        isAvailable: true
      },
      {
        categoryId: catMap['Sauce'],
        name: 'Ranch Sauce',
        description: 'Creamy, herb-infused buttermilk ranch dressing with garlic, onion, and fresh herbs.',
        image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&auto=format&fit=crop&q=60',
        basePrice: 15,
        variations: [],
        addOns: [],
        ingredients: [],
        isAvailable: true
      },
      {
        categoryId: catMap['Sauce'],
        name: 'BBQ Sauce',
        description: 'Sweet, smoky hickory barbecue dipping sauce with molasses and brown sugar glaze.',
        image: 'https://images.unsplash.com/photo-1472476443507-c7a5948772fc?w=500&auto=format&fit=crop&q=60',
        basePrice: 15,
        variations: [],
        addOns: [],
        ingredients: [],
        isAvailable: true
      },
      {
        categoryId: catMap['Sauce'],
        name: 'Cheddar Cheese',
        description: 'Warm, rich, velvety melted golden American cheddar cheese dipping sauce.',
        image: 'https://images.unsplash.com/photo-1528736235302-52922df5c122?w=500&auto=format&fit=crop&q=60',
        basePrice: 20,
        variations: [],
        addOns: [],
        ingredients: [],
        isAvailable: true
      },
      {
        categoryId: catMap['Sauce'],
        name: 'Garlic Sauce',
        description: 'Authentic Mediterranean toum cream: whipped garlic, lemon juice, and oil.',
        image: 'https://images.unsplash.com/photo-1574894709920-11b28e7367e3?w=500&auto=format&fit=crop&q=60',
        basePrice: 15,
        variations: [],
        addOns: [],
        ingredients: [],
        isAvailable: true
      },

      // ==========================================
      // 7. Shawarma Section (9 items)
      // ==========================================
      {
        categoryId: catMap['Shawarma'],
        name: 'Chicken Shawarma',
        description: 'Thinly shaved rotisserie chicken wrapped in toasted Saj bread with garlic toum and pickled cucumbers.',
        image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=500&auto=format&fit=crop&q=60',
        basePrice: 85,
        variations: [
          { name: 'Standard Saj (1 Roll)', priceAdjustment: 0 },
          { name: 'Double Arabi Box', priceAdjustment: 50 }
        ],
        addOns: [
          { name: 'Extra Toum Dip', price: 15 },
          { name: 'Melted Mozzarella Inside', price: 20 }
        ],
        ingredients: [
          { name: 'Garlic Cream', isRemovable: true },
          { name: 'Pickles', isRemovable: true },
          { name: 'French Fries Inside', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Shawarma'],
        name: 'Beef Shawarma',
        description: 'Marinated beef shawarma strips wrapped in toasted Saj bread with sumac-parsley onions, ripe tomatoes, and sesame tahini.',
        image: 'https://images.unsplash.com/photo-1561651823-34feb02250e4?w=500&auto=format&fit=crop&q=60',
        basePrice: 100,
        variations: [
          { name: 'Standard Saj (1 Roll)', priceAdjustment: 0 },
          { name: 'Double Arabi Box', priceAdjustment: 55 }
        ],
        addOns: [
          { name: 'Extra Tahini', price: 15 },
          { name: 'Pomegranate Molasses', price: 15 }
        ],
        ingredients: [
          { name: 'Onions with Sumac', isRemovable: true },
          { name: 'Tomatoes', isRemovable: true },
          { name: 'Tahini', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Shawarma'],
        name: 'Mix Shawarma',
        description: 'The best of both worlds: chicken and beef shawarma wrapped in toasted Saj bread with garlic toum and tahini dressing.',
        image: 'https://images.unsplash.com/photo-1561651823-34feb02250e4?w=500&auto=format&fit=crop&q=60',
        basePrice: 105,
        variations: [
          { name: 'Standard Saj', priceAdjustment: 0 },
          { name: 'Double Arabi Box', priceAdjustment: 55 }
        ],
        addOns: [
          { name: 'Melted Mozzarella', price: 20 },
          { name: 'Extra Toum & Tahini', price: 20 }
        ],
        ingredients: [
          { name: 'Pickles', isRemovable: true },
          { name: 'Tomatoes', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Shawarma'],
        name: 'Chicken Fattah',
        description: 'Basmati rice and crispy toasted pita chips smothered in garlic yogurt sauce and topped with hot rotisserie chicken shawarma.',
        image: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=500&auto=format&fit=crop&q=60',
        basePrice: 110,
        variations: [
          { name: 'Single Bowl', priceAdjustment: 0 },
          { name: 'Family Platter', priceAdjustment: 85 }
        ],
        addOns: [
          { name: 'Extra Garlic Sauce', price: 15 },
          { name: 'Toasted Almonds', price: 20 }
        ],
        ingredients: [
          { name: 'Garlic Sauce', isRemovable: false },
          { name: 'Crispy Bread', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Shawarma'],
        name: 'Beef Fattah',
        description: 'Aromatic yellow basmati rice with crunchy toasted bread, topped with spiced beef shawarma and rich tahini garlic sauce.',
        image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60',
        basePrice: 125,
        variations: [
          { name: 'Single Bowl', priceAdjustment: 0 },
          { name: 'Family Platter', priceAdjustment: 95 }
        ],
        addOns: [
          { name: 'Extra Tahini', price: 15 },
          { name: 'Pomegranate Seeds', price: 20 }
        ],
        ingredients: [
          { name: 'Sumac Onions', isRemovable: true },
          { name: 'Crispy Bread', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Shawarma'],
        name: 'Mix Fattah',
        description: 'Basmati rice and crispy golden pita with half chicken shawarma and half beef shawarma, topped with dual toum and tahini sauces.',
        image: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=500&auto=format&fit=crop&q=60',
        basePrice: 130,
        variations: [
          { name: 'Single Bowl', priceAdjustment: 0 },
          { name: 'Family Platter', priceAdjustment: 100 }
        ],
        addOns: [
          { name: 'Extra Garlic & Tahini', price: 20 },
          { name: 'Toasted Nuts', price: 25 }
        ],
        ingredients: [
          { name: 'Crispy Bread', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Shawarma'],
        name: 'Chicken Maria',
        description: 'Crispy toasted pita flatbread stuffed with spiced chicken shawarma, melted mozzarella cheese, and garlic dip, sliced into wedges.',
        image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRxgmlDLQ5Lahhc2A1ojDho7XAeZYt2Q3Fe9Yv76mOZ475qndunGj0cJ4p8&s=10',
        basePrice: 95,
        variations: [
          { name: 'Standard (4 Wedges)', priceAdjustment: 0 },
          { name: 'Double (8 Wedges)', priceAdjustment: 55 }
        ],
        addOns: [
          { name: 'Extra Mozzarella', price: 20 },
          { name: 'Spicy Harissa', price: 15 }
        ],
        ingredients: [
          { name: 'Pickles', isRemovable: true },
          { name: 'Garlic Cream', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Shawarma'],
        name: 'Beef Maria',
        description: 'Toasted flatbread pressed with tender beef shawarma, tomatoes, sumac onions, and melted mozzarella cheese.',
        image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=500&auto=format&fit=crop&q=60',
        basePrice: 110,
        variations: [
          { name: 'Standard (4 Wedges)', priceAdjustment: 0 },
          { name: 'Double (8 Wedges)', priceAdjustment: 65 }
        ],
        addOns: [
          { name: 'Extra Tahini', price: 15 },
          { name: 'Extra Mozzarella', price: 20 }
        ],
        ingredients: [
          { name: 'Tomatoes', isRemovable: true },
          { name: 'Sumac Onions', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Shawarma'],
        name: 'Mix Maria',
        description: 'Toasted flatbread packed with both chicken and beef shawarma, mozzarella cheese, and special mixed sauce.',
        image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=500&auto=format&fit=crop&q=60',
        basePrice: 115,
        variations: [
          { name: 'Standard (4 Wedges)', priceAdjustment: 0 },
          { name: 'Double (8 Wedges)', priceAdjustment: 65 }
        ],
        addOns: [
          { name: 'Extra Mozzarella', price: 20 },
          { name: 'Toum Cup', price: 15 }
        ],
        ingredients: [
          { name: 'Pickles', isRemovable: true }
        ],
        isAvailable: true
      },

      // ==========================================
      // 8. Grills Section (Quarter 1/4 kg, Half 1/2 kg, Kilo 1 kg)
      // ==========================================
      {
        categoryId: catMap['Grills'],
        name: 'Kebab',
        description: 'Tender marinated lamb and veal cubes grilled over natural charcoal, served with basmati rice, baladi bread, tahini, and green salad.',
        image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=500&auto=format&fit=crop&q=60',
        basePrice: 220,
        variations: [
          { name: ' 1/4 kg', priceAdjustment: 0 },
          { name: ' 1/2 kg', priceAdjustment: 210 },
          { name: '  1  kg', priceAdjustment: 620 }
        ],
        addOns: [
          { name: 'Extra Tahini Dip', price: 15 },
          { name: 'Basmati Rice with Nuts', price: 30 },
          { name: 'Charcoal Grilled Vegetables', price: 25 }
        ],
        ingredients: [
          { name: 'Parsley & Sumac Onions', isRemovable: true },
          { name: 'Grilled Tomatoes & Peppers', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Grills'],
        name: 'Kofta',
        description: 'Traditional Egyptian minced beef skewers seasoned with authentic spices grilled over charcoal, served with saffron rice, tahini, and warm bread.',
        image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&auto=format&fit=crop&q=60',
        basePrice: 160,
        variations: [
          { name: '1/4 kg', priceAdjustment: 0 },
          { name: '1/2 kg', priceAdjustment: 150 },
          { name: ' 1  kg', priceAdjustment: 440 }
        ],
        addOns: [
          { name: 'Extra Tahini Dip', price: 15 },
          { name: 'Mixed Pickles', price: 10 },
          { name: 'Saffron Basmati Rice', price: 25 }
        ],
        ingredients: [
          { name: 'Parsley & Sumac Onions', isRemovable: true },
          { name: 'Grilled Hot Pepper', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Grills'],
        name: 'Tarb',
        description: 'Savory spiced minced meat wrapped in crispy charcoal-grilled lamb caul fat, served with rice, tahini, and fresh baladi bread.',
        image: 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=500&auto=format&fit=crop&q=60',
        basePrice: 180,
        variations: [
          { name: ' 1/4 kg', priceAdjustment: 0 },
          { name: ' 1/2 kg', priceAdjustment: 170 },
          { name: '  1  kg', priceAdjustment: 500 }
        ],
        addOns: [
          { name: 'Extra Tahini Dip', price: 15 },
          { name: 'Baladi Salad', price: 15 },
          { name: 'Warm Baladi Bread', price: 10 }
        ],
        ingredients: [
          { name: 'Fresh Parsley Bed', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Grills'],
        name: 'Shish Tawook',
        description: 'Tender chicken cubes marinated in yogurt, herbs, and oriental spices grilled with onions and bell peppers, served with basmati rice, garlic toum, and bread.',
        image: 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=500&auto=format&fit=crop&q=60',
        basePrice: 140,
        variations: [
          { name: '1/4 kg', priceAdjustment: 0 },
          { name: '1/2 kg', priceAdjustment: 130 },
          { name: ' 1  kg', priceAdjustment: 380 }
        ],
        addOns: [
          { name: 'Extra Garlic Toum Sauce', price: 15 },
          { name: 'Golden French Fries', price: 25 },
          { name: 'Yellow Basmati Rice', price: 25 }
        ],
        ingredients: [
          { name: 'Grilled Onions & Peppers', isRemovable: true },
          { name: 'Fresh Parsley', isRemovable: true }
        ],
        isAvailable: true
      },

      // ==========================================
      // 9. Drinks
      // ==========================================
      {
        categoryId: catMap['Drinks'],
        name: 'Fresh Mint Lemonade',
        description: 'Freshly squeezed lemons blended with fragrant garden mint and crushed ice.',
        image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&auto=format&fit=crop&q=60',
        basePrice: 35,
        variations: [
          { name: 'Regular Glass', priceAdjustment: 0 },
          { name: 'Large Pitcher Glass', priceAdjustment: 15 }
        ],
        addOns: [
          { name: 'Extra Mint Leaves', price: 5 },
          { name: 'Chia Seeds', price: 10 }
        ],
        ingredients: [
          { name: 'Mint Leaves', isRemovable: true },
          { name: 'Sugar Syrup', isRemovable: true },
          { name: 'Crushed Ice', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Drinks'],
        name: 'Fresh Orange Juice',
        description: '100% natural freshly squeezed orange juice, cold and refreshing with no added sugar.',
        image: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=500&auto=format&fit=crop&q=60',
        basePrice: 40,
        variations: [
          { name: 'Regular Glass', priceAdjustment: 0 },
          { name: 'Large Glass', priceAdjustment: 15 }
        ],
        addOns: [],
        ingredients: [
          { name: 'Ice Cubes', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Drinks'],
        name: 'Sparkling Soda',
        description: 'Chilled canned carbonated beverage served with ice cup.',
        image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=500&auto=format&fit=crop&q=60',
        basePrice: 20,
        variations: [
          { name: 'Cola Can (330ml)', priceAdjustment: 0 },
          { name: 'Diet Cola Can (330ml)', priceAdjustment: 0 },
          { name: 'Lemon-Lime Soda (330ml)', priceAdjustment: 0 },
          { name: 'Orange Soda (330ml)', priceAdjustment: 0 }
        ],
        addOns: [],
        ingredients: [
          { name: 'Ice Cup', isRemovable: true },
          { name: 'Lemon Wedge', isRemovable: true }
        ],
        isAvailable: true
      },
      {
        categoryId: catMap['Drinks'],
        name: 'Mineral Water',
        description: 'Chilled pure natural mineral water.',
        image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=500&auto=format&fit=crop&q=60',
        basePrice: 15,
        variations: [
          { name: 'Small Bottle (500ml)', priceAdjustment: 0 },
          { name: 'Large Bottle (1.5L)', priceAdjustment: 10 }
        ],
        addOns: [],
        ingredients: [],
        isAvailable: true
      }
    ];

    await Product.insertMany(products);
    console.log(`[Seed] Database updated: ${insertedCategories.length} categories, ${products.length} dishes created.`);
  }
}

// Allow standalone run: node seed/seedData.js [--fresh]
if (require.main === module) {
  const { connectDB, disconnectDB } = require('../config/db');
  (async () => {
    try {
      await connectDB();
      if (process.argv.includes('--fresh')) {
        console.log('[Seed] Dropping existing collections...');
        await Table.deleteMany({});
        await TableSession.deleteMany({});
        await Order.deleteMany({});
        await Category.deleteMany({});
        await Product.deleteMany({});
      }
      await seedDatabaseIfEmpty();
      console.log('[Seed] Done.');
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error('[Seed Error]:', err);
      process.exit(1);
    }
  })();
}

module.exports = { seedDatabaseIfEmpty, ensurePrimaryAdmin };
