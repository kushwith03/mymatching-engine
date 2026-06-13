import db from '../../src/database/knex.js';
import * as userService from '../../src/modules/user/user.service.js';
import logger from '../../src/utils/logger.js';

async function migrate() {
  logger.info('Starting username migration...');

  const users = await db('users').whereNull('username');
  logger.info(`Found ${users.length} users requiring username assignment.`);

  for (const user of users) {
    try {
      const baseName = user.display_name || user.primary_email?.split('@')[0] || 'user';
      const username = await userService.generateUniqueUsername(baseName);
      
      await db('users').where({ id: user.id }).update({
        username,
        updated_at: new Date()
      });
      
      logger.info(`Migrated User ${user.id}: @${username}`);
    } catch (error) {
      logger.error(`Failed to migrate user ${user.id}:`, error);
    }
  }

  logger.info('Username migration complete.');
  process.exit(0);
}

migrate();
