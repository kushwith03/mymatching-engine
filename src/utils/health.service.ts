import db from '../database/knex.js';
import { redisClient } from '../database/redis.js';
import logger from '../utils/logger.js';

export interface HealthStatus {
  status: 'OK' | 'DEGRADED' | 'ERROR';
  timestamp: string;
  services: {
    database: 'UP' | 'DOWN';
    cache: 'UP' | 'DOWN';
  };
}

export const getHealth = async (): Promise<HealthStatus> => {
  let dbStatus: 'UP' | 'DOWN' = 'UP';
  let redisStatus: 'UP' | 'DOWN' = 'UP';

  // 1. Probe PostgreSQL (Neon)
  try {
    await db.raw('SELECT 1');
  } catch (error) {
    dbStatus = 'DOWN';
    logger.error('Health Check: Database connection failed', error);
  }

  // 2. Probe Redis (Render)
  try {
    if (redisClient.isOpen) {
      await redisClient.ping();
    } else {
      redisStatus = 'DOWN';
    }
  } catch (error) {
    redisStatus = 'DOWN';
    logger.error('Health Check: Redis connection failed', error);
  }

  const overallStatus = dbStatus === 'UP' && redisStatus === 'UP' ? 'OK' : 'DEGRADED';

  return {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    services: {
      database: dbStatus,
      cache: redisStatus,
    },
  };
};
