const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

module.exports = {
  PORT: process.env.PORT || 5000,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/restaurant_db',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:4200',
  NODE_ENV: process.env.NODE_ENV || 'development',
  ADMIN_AUTH_SECRET: process.env.ADMIN_AUTH_SECRET || 'robobite-admin-auth-secret-2026',
  PRIMARY_ADMIN_EMAIL: process.env.PRIMARY_ADMIN_EMAIL || 'admin@robobite.com',
  PRIMARY_ADMIN_PASSWORD: process.env.PRIMARY_ADMIN_PASSWORD || 'RoboBite@2026',
  PRIMARY_ADMIN_NAME: process.env.PRIMARY_ADMIN_NAME || 'Primary Admin',
  DEFAULT_CHEF_EMAIL: process.env.DEFAULT_CHEF_EMAIL || 'chef@robobite.com',
  DEFAULT_CHEF_PASSWORD: process.env.DEFAULT_CHEF_PASSWORD || 'Chef@2026',
  DEFAULT_CASHIER_EMAIL: process.env.DEFAULT_CASHIER_EMAIL || 'cashier@robobite.com',
  DEFAULT_CASHIER_PASSWORD: process.env.DEFAULT_CASHIER_PASSWORD || 'Cashier@2026'
};
