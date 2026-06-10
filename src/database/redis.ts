import { createClient } from 'redis';
import { config } from '../config/index.js';
import logger from '../utils/logger.js';

export const redisClient = createClient({
  url: config.redis.url,
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 0) {
        return false; // Stop retrying after first failure
      }
      return 500;
    }
  }
});

redisClient.on('error', (err) => {
  if (err.code === 'ECONNREFUSED') {
    // Silence connection refused log spam
    return;
  }
  logger.error('Redis Client Error', err);
});

export const connectRedis = async () => {
  try {
    await redisClient.connect();
    logger.info('Redis connected successfully');
  } catch (error) {
    logger.warn('NOTICE: Redis not found at ' + config.redis.url + '. Automation is DISABLED.');
  }
};
