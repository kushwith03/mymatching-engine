import db from '../../src/database/knex.js';
import logger from '../../src/utils/logger.js';

/**
 * DEVELOPMENT ONLY: Identity Verification Metadata Backfill
 * 
 * Goal: Retroactively populate missing demographic fields (verified_name, verified_dob, 
 * verified_gender, verified_age) in the user_verifications table for already verified users.
 * 
 * Note: By architectural design, MyMatching discards the raw Aadhaar XML immediately 
 * after the initial verification hash is generated to protect user privacy. 
 * Because of this zero-retention policy, if the data was not extracted and saved 
 * into the metadata JSONB column at the time of verification, it is permanently lost 
 * and cannot be recovered from the database.
 * 
 * This script will identify and report on those unrecoverable rows.
 */
async function backfillIdentityMetadata() {
  logger.info('--- Starting Identity Metadata Backfill Analysis ---');

  try {
    // 1. Fetch all successful government ID verifications
    const verifications = await db('user_verifications')
      .where({ type: 'IDENTITY_GOV', status: 'VERIFIED' });

    let unrecoverableCount = 0;
    let alreadyPopulatedCount = 0;
    let missingMetadataCount = 0;

    logger.info(`Found ${verifications.length} total government verifications.`);

    for (const verification of verifications) {
      const metadata = verification.metadata || {};

      // Check if the metadata is completely missing (unlikely, but safe to check)
      if (!metadata || Object.keys(metadata).length === 0) {
        logger.warn(`User ${verification.user_id} (Verification ID: ${verification.id}) has NULL or empty metadata.`);
        missingMetadataCount++;
        continue;
      }

      // Check if it already has the required fields
      const hasName = 'verified_name' in metadata;
      const hasDob = 'verified_dob' in metadata;
      const hasAge = 'verified_age' in metadata;
      const hasGender = 'verified_gender' in metadata;

      if (hasName && hasDob && hasAge && hasGender) {
        alreadyPopulatedCount++;
        continue;
      }

      // If fields are missing, they cannot be recovered because we don't store the raw XML.
      logger.error(
        `UNRECOVERABLE DATA LOSS: User ${verification.user_id} (Verification ID: ${verification.id}) ` +
        `is missing detailed demographic metadata. Raw XML was discarded per privacy policy.`
      );
      unrecoverableCount++;
    }

    logger.info('--- Backfill Analysis Summary ---');
    logger.info(`Total Verifications: ${verifications.length}`);
    logger.info(`Already Populated: ${alreadyPopulatedCount}`);
    logger.info(`Unrecoverable (Missing Fields, XML Destroyed): ${unrecoverableCount}`);
    logger.info(`Invalid/Empty Metadata Records: ${missingMetadataCount}`);
    
    if (unrecoverableCount > 0) {
      logger.info(
        '\nRecommendation: To populate these fields for affected users, they must ' +
        're-complete the identity verification flow (e.g., re-upload their Aadhaar ZIP) ' +
        'so the new demographic extraction pipeline can process the data.'
      );
    }

  } catch (error) {
    logger.error('Error during backfill analysis:', error);
  } finally {
    await db.destroy();
  }
}

// Execute only if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  backfillIdentityMetadata().catch(console.error);
}
