import db from '../../database/knex.js';
import { TrustTier, IdentityTier, TRUST_CONFIG } from './trust.types.js';

export const calculateTier = (score: number, activitiesCount: number): TrustTier => {
  const { TIERS } = TRUST_CONFIG;

  if (
    activitiesCount >= TIERS[TrustTier.ELITE_MEMBER].minActivities &&
    score >= TIERS[TrustTier.ELITE_MEMBER].minScore
  ) {
    return TrustTier.ELITE_MEMBER;
  }
  if (
    activitiesCount >= TIERS[TrustTier.TRUSTED_MEMBER].minActivities &&
    score >= TIERS[TrustTier.TRUSTED_MEMBER].minScore
  ) {
    return TrustTier.TRUSTED_MEMBER;
  }
  if (
    activitiesCount >= TIERS[TrustTier.RELIABLE_MEMBER].minActivities &&
    score >= TIERS[TrustTier.RELIABLE_MEMBER].minScore
  ) {
    return TrustTier.RELIABLE_MEMBER;
  }
  return TrustTier.NEW_MEMBER;
};

/**
 * Recalculates and updates the user's identity_tier based on all verification records.
 * Follows the cumulative "highest tier reached" principle.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const recalculateIdentityTier = async (userId: string, trx?: any): Promise<number> => {
  const connection = trx || db;

  // PERFORMANCE TRADEOFF:
  // We fetch all verification factors sequentially instead of using Promise.all.
  // This explicitly sacrifices parallel execution to prevent a Knex/PostgreSQL deprecation
  // warning ("Calling a function on a destroyed connection") that occurs when multiple
  // queries attempt to multiplex concurrently on a single shared transaction (trx) stream.
  // This introduces a minor performance penalty but ensures transaction stability.
  const user = await connection('users').where({ id: userId }).first();
  const govVerified = await connection('user_verifications')
    .where({ user_id: userId, type: 'IDENTITY_GOV', status: 'VERIFIED' })
    .first();
  const googleIdentity = await connection('user_identities')
    .where({ user_id: userId, provider: 'GOOGLE' })
    .first();

  if (!user) return IdentityTier.GOOGLE_VERIFIED;

  const phoneIdentity = user.phone_number !== null && user.phone_number !== undefined;

  let targetTier = IdentityTier.GOOGLE_VERIFIED;

  // STRICT CUMULATIVE LOGIC:
  // Tier 2: Gov ID AND Phone
  if (govVerified && phoneIdentity) {
    targetTier = IdentityTier.GOV_ID_VERIFIED;
  }
  // Tier 1: Just Phone (or Phone + Google)
  else if (phoneIdentity) {
    targetTier = IdentityTier.PHONE_VERIFIED;
  }
  // Tier 0: Just Google
  else if (googleIdentity) {
    targetTier = IdentityTier.GOOGLE_VERIFIED;
  }

  await updateTier(userId, targetTier, connection);
  return targetTier;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const updateTier = async (userId: string, tier: number, connection: any) => {
  await connection('users')
    .where({ id: userId })
    .update({ identity_tier: tier, updated_at: new Date() });
};
