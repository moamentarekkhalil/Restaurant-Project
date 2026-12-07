const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const { initSocket } = require('./sockets/socketManager');
const { seedDatabaseIfEmpty } = require('./seed/seedData');

async function startServer() {
  try {
    // 1. Connect Database
    await connectDB();

    // 2. Ensure initial seed data exists
    await seedDatabaseIfEmpty();

    // 3. Create HTTP & Socket.IO server
    const server = http.createServer(app);
    const io = new Server(server, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST', 'PUT', 'DELETE']
      }
    });

    // 4. Initialize Socket.IO event handlers
    initSocket(io);

    // 5. Start listening
    const PORT = env.PORT || 5000;
    server.listen(PORT, () => {
      console.log(`=================================================`);
      console.log(`🚀 Restaurant API Server running on port ${PORT}`);
      console.log(`📡 Socket.IO initialized for real-time events`);
      console.log(`🏢 Restaurant dine-in branch initialized`);
      console.log(`=================================================`);
    });

    return { server, io };
  } catch (error) {
    console.error('Fatal Server Startup Error:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { startServer };
