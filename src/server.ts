import app from './app.js';
import { config, validateConfig } from './config/index.js';
import logger from './utils/logger.js';
import { connectPostgres } from './database/postgres.js';
import { connectRedis } from './database/redis.js';
import { startTrustWorker } from './workers/trust.worker.js';

const startServer = async () => {
  try {
    validateConfig();
    await connectPostgres();
    await connectRedis();
    
    startTrustWorker();
    logger.info('Workers initialized');

    app.listen(config.port, () => {
      logger.info(`Server running on port ${config.port} in ${config.nodeEnv} mode`);
      logger.info(`Allowed CORS Origins: ${config.cors.origins.join(', ')}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
