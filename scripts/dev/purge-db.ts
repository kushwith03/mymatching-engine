import db from '../../src/database/knex.js';
import logger from '../../src/utils/logger.js';

/**
 * DEVELOPMENT ONLY: Total Database Purge
 * 
 * This script wipes ALL user data, activities, and trust records 
 * to provide a clean slate for development.
 */
async function purgeDatabase() {
  logger.info('--- INITIALIZING TOTAL DATABASE PURGE ---');
  
  try {
    // Determine existing tables to avoid "relation does not exist" errors
    const tablesResult = await db.raw(`
      SELECT tablename 
      FROM pg_catalog.pg_tables 
      WHERE schemaname = 'public'
    `);
    const existingTables = tablesResult.rows.map((t: any) => t.tablename);
    
    const safeDelete = async (trx: any, tableName: string) => {
      if (existingTables.includes(tableName)) {
        logger.info(`Purging ${tableName}...`);
        await trx(tableName).del();
      } else {
        logger.warn(`Skipping ${tableName} (does not exist)`);
      }
    };

    await db.transaction(async (trx) => {
      // 1. Wipe Feedback & Support
      await safeDelete(trx, 'feedback');
      await safeDelete(trx, 'user_reports');
      await safeDelete(trx, 'user_blocks');

      // 2. Wipe Trust & Review Data
      await safeDelete(trx, 'reviews');
      await safeDelete(trx, 'trust_history');
      await safeDelete(trx, 'user_restrictions');
      await safeDelete(trx, 'attendance_outcomes'); // Current name
      await safeDelete(trx, 'trust_outcomes');      // Legacy name

      // 3. Wipe Activity & Participation Data
      await safeDelete(trx, 'attendance');
      await safeDelete(trx, 'activity_participants');
      await safeDelete(trx, 'activities');

      // 4. Wipe User Identity & Verification Data
      await safeDelete(trx, 'user_verifications');
      await safeDelete(trx, 'user_identities');
      await safeDelete(trx, 'user_agreements');
      await safeDelete(trx, 'refresh_tokens');
      await safeDelete(trx, 'otp_codes');
      await safeDelete(trx, 'users');

      // 5. Wipe Policies (System Data)
      await safeDelete(trx, 'policies');
    });

    logger.info('--- PURGE COMPLETE: Database is clean ---');
    logger.info('Note: You should now run "npm run seed:run" to restore system-required data (like legal policies).');
  } catch (error) {
    logger.error('PURGE FAILED:', error);
  } finally {
    await db.destroy();
  }
}

purgeDatabase();
