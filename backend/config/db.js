const mongoose = require('mongoose');
const env = require('./env');

let mongoServer = null;

async function connectDB() {
  let uri = env.MONGODB_URI;

  if (process.env.NODE_ENV === 'test' || env.NODE_ENV === 'test') {
    const testDb = `rest_test_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    uri = `mongodb://127.0.0.1:27017/${testDb}`;
  } else if (!uri) {
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongoServer = await MongoMemoryServer.create();
      uri = mongoServer.getUri();
      console.log(`[Database] Using in-memory Mongo instance at ${uri}`);
    } catch (err) {
      console.warn('[Database] mongodb-memory-server could not start, trying fallback URI', err.message);
      uri = 'mongodb://127.0.0.1:27017/restaurant_db';
    }
  }

  try {
    await mongoose.connect(uri);
    console.log(`[Database] MongoDB successfully connected to ${uri}`);
  } catch (error) {
    console.error(`[Database Error] Connection failed: ${error.message}`);
    // If external URI failed and we hadn't tried memory server yet, fallback to memory server
    if (!mongoServer && env.NODE_ENV !== 'production') {
      try {
        console.log('[Database] Attempting fallback to mongodb-memory-server...');
        const { MongoMemoryServer } = require('mongodb-memory-server');
        mongoServer = await MongoMemoryServer.create();
        uri = mongoServer.getUri();
        await mongoose.connect(uri);
        console.log(`[Database] Connected to fallback memory MongoDB at ${uri}`);
        return;
      } catch (innerErr) {
        console.error('[Database Error] Fallback also failed:', innerErr.message);
      }
    }
    throw error;
  }
}

async function disconnectDB() {
  if (process.env.NODE_ENV === 'test' || env.NODE_ENV === 'test') {
    try {
      if (mongoose.connection?.db) {
        await mongoose.connection.db.dropDatabase();
      }
    } catch (_) {}
  }
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
}

module.exports = { connectDB, disconnectDB };
