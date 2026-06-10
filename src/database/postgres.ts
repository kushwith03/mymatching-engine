import pg from 'pg';
import { config } from '../config/index.js';
import logger from '../utils/logger.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: config.db.url,
});

export const connectPostgres = async () => {
  try {
    await pool.query('SELECT 1');
    logger.info('PostgreSQL connected successfully (PostGIS ready)');
  } catch (error) {
    logger.error('PostgreSQL connection error:', error);
    process.exit(1);
  }
};
