import { Redis } from 'ioredis';
import { config } from '../config/index.js';
import logger from '../utils/logger.js';

/**
 * Creates a dedicated Redis connection for BullMQ.
 * BullMQ requires dedicated connections for workers and queues
 * and uses IORedis (unlike the main app which uses redis).
 */
export const createBullConnection = (name: string) => {
  const connection = new Redis(config.redis.url, {
    maxRetriesPerRequest: null,
    retryStrategy: (times) => Math.min(times * 50, 2000),
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  connection.on('error', (err: any) => {
    // Suppress connection spam in development, but surface it in production
    if (err.code === 'ECONNREFUSED' && config.nodeEnv !== 'production') {
      return;
    }
    logger.error(`[BullMQ - ${name}] Redis Connection Error:`, err);
  });

  // Cast to any internally to resolve IORedis/BullMQ type definition mismatches
  // without polluting the worker files.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return connection as any;
};
