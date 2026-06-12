import db from '../../database/knex.js';
import { TrustTier, IdentityTier, TRUST_CONFIG } from './trust.types.js';

export const calculateTier = (score: number, activitiesCount: number): TrustTier => {
  const { TIERS } = TRUST_CONFIG;

  if (activitiesCount >= TIERS[TrustTier.ELITE_MEMBER].minActivities && score >= TIERS[TrustTier.ELITE_MEMBER].minScore) {
    return TrustTier.ELITE_MEMBER;
  }
  if (activitiesCount >= TIERS[TrustTier.TRUSTED_MEMBER].minActivities && score >= TIERS[TrustTier.TRUSTED_MEMBER].minScore) {
    return TrustTier.TRUSTED_MEMBER;
  }
  if (activitiesCount >= TIERS[TrustTier.RELIABLE_MEMBER].minActivities && score >= TIERS[TrustTier.RELIABLE_MEMBER].minScore) {
    return TrustTier.RELIABLE_MEMBER;
  }
  return TrustTier.NEW_MEMBER;
};

/**
 * Recalculates and updates the user's identity_tier based on all verification records.
 * Follows the cumulative "highest tier reached" principle.
 */
export const recalculateIdentityTier = async (userId: string, trx?: any): Promise<number> => {
  const connection = trx || db;

  // 1. Check for Government ID Verification (Highest)
  const govVerified = await connection('user_verifications')
    .where({ user_id: userId, type: 'IDENTITY_GOV', status: 'VERIFIED' })
    .first();

  if (govVerified) {
    await updateTier(userId, IdentityTier.GOV_ID_VERIFIED, connection);
    return IdentityTier.GOV_ID_VERIFIED;
  }

  // 2. Check for Phone Verification (Linked via OTP identity)
  const phoneVerified = await connection('user_identities')
    .where({ user_id: userId, provider: 'OTP' })
    .first();

  if (phoneVerified) {
    await updateTier(userId, IdentityTier.PHONE_VERIFIED, connection);
    return IdentityTier.PHONE_VERIFIED;
  }

  // 3. Check for Google Verification (Baseline)
  const googleVerified = await connection('user_identities')
    .where({ user_id: userId, provider: 'GOOGLE' })
    .first();

  if (googleVerified) {
    await updateTier(userId, IdentityTier.GOOGLE_VERIFIED, connection);
    return IdentityTier.GOOGLE_VERIFIED;
  }

  // Default to Tier 0 if nothing found (assuming they must have at least one identity to exist)
  return IdentityTier.GOOGLE_VERIFIED;
};

const updateTier = async (userId: string, tier: number, connection: any) => {
  await connection('users')
    .where({ id: userId })
    .update({ identity_tier: tier, updated_at: new Date() });
};
