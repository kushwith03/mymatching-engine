// Suppress BullMQ's annoying eviction policy warnings in development
if (process.env.NODE_ENV !== 'production') {
  const originalWarn = console.warn;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  console.warn = (...args: any[]) => {
    if (typeof args[0] === 'string' && args[0].includes('Eviction policy is')) return;
    originalWarn(...args);
  };
  const originalLog = console.log;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  console.log = (...args: any[]) => {
    if (typeof args[0] === 'string' && args[0].includes('Eviction policy is')) return;
    originalLog(...args);
  };
}

import app from './app.js';
import { config, validateConfig } from './config/index.js';
import logger from './utils/logger.js';
import { connectPostgres } from './database/postgres.js';
import { connectRedis, redisClient } from './database/redis.js';
import { startTrustWorker } from './workers/trust.worker.js';
import { startEmailWorker } from './workers/email.worker.js';
import { startNotificationWorker } from './workers/notification.worker.js';

import { createServer } from 'http';
import { createAdapter } from '@socket.io/redis-adapter';
import { setupSocketHandlers } from './modules/chat/chat.socket.js';
import { io } from './socket.js';

const startServer = async () => {
  try {
    validateConfig();
    await connectPostgres();
    await connectRedis();

    // Setup Socket.IO Redis Adapter
    if (redisClient.isOpen) {
      const pubClient = redisClient;
      const subClient = pubClient.duplicate();
      await subClient.connect();
      io.adapter(createAdapter(pubClient, subClient));
    }

    // Create HTTP server and attach socket.io
    const httpServer = createServer(app);
    io.attach(httpServer);

    // Initialize Socket Handlers
    setupSocketHandlers(io);

    startTrustWorker();
    startEmailWorker();
    startNotificationWorker();
    logger.info('Workers initialized');

    httpServer.listen(config.port, () => {
      logger.info(`Server running on port ${config.port} in ${config.nodeEnv} mode`);
      logger.info(`Allowed CORS Origins: ${config.cors.origins.join(', ')}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
