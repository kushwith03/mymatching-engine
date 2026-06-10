import { createClient } from 'redis';
import { config } from '../config/index.js';
import logger from '../utils/logger.js';

export const redisClient = createClient({
  url: config.redis.url,
});

redisClient.on('error', (err) => logger.error('Redis Client Error', err));

export const connectRedis = async () => {
  try {
    await redisClient.connect();
    logger.info('Redis connected successfully');
  } catch (error) {
    logger.error('Redis connection error:', error);
    process.exit(1);
  }
};
