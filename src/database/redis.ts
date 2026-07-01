import { createClient } from 'redis';
import { config } from '../config/index.js';
import logger from '../utils/logger.js';

export const redisClient = createClient({
  url: config.redis.url,
  socket: {
    connectTimeout: 10000,
    reconnectStrategy: (retries) => {
      // Exponential backoff: 50ms, 100ms, 200ms... capped at 3000ms
      const delay = Math.min(retries * 50, 3000);
      return delay;
    },
  },
});

redisClient.on('error', (err) => {
  if (err.code === 'ECONNREFUSED') {
    // Silence connection refused log spam
    return;
  }
  logger.error('Redis Client Error', err);
});

// Initiate connection immediately to avoid "client closed" errors during middleware initialization
// eslint-disable-next-line @typescript-eslint/no-unused-vars
redisClient.connect().catch((error) => {
  logger.warn('NOTICE: Initial Redis connection failed. Automation may be disabled.');
});

export const connectRedis = async () => {
  try {
    if (!redisClient.isOpen) {
      await redisClient.connect();
    }
    logger.info('Redis connected successfully');
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (error) {
    logger.warn('NOTICE: Redis not found at ' + config.redis.url + '. Automation is DISABLED.');
  }
};
