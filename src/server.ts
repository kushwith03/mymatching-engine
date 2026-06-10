import app from './app.js';
import { config } from './config/index.js';
import logger from './utils/logger.js';
import { connectPostgres } from './database/postgres.js';
import { connectRedis } from './database/redis.js';

const startServer = async () => {
  try {
    await connectPostgres();
    await connectRedis();

    app.listen(config.port, () => {
      logger.info(`Server running on port ${config.port} in ${config.nodeEnv} mode`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
