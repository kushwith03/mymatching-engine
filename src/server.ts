// Suppress BullMQ's annoying eviction policy warnings in development
if (process.env.NODE_ENV !== 'production') {
  const originalWarn = console.warn;
  console.warn = (...args: any[]) => {
    if (typeof args[0] === 'string' && args[0].includes('Eviction policy is')) return;
    originalWarn(...args);
  };
  const originalLog = console.log;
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
import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { setupSocketHandlers } from './modules/chat/chat.socket.js';

const httpServer = createServer(app);

export const io = new Server(httpServer, {
  cors: {
    origin: config.cors.origins,
    credentials: true,
  },
});

const startServer = async () => {
  try {
    validateConfig();
    await connectPostgres();
    await connectRedis();

    // Setup Socket.IO Redis Adapter
    if (redisClient.isOpen) {
      const pubClient = redisClient;
      const subClient = pubClient.duplicate();
      io.adapter(createAdapter(pubClient, subClient));
    }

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
