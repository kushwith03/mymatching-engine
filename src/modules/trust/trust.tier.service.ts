import { TrustTier, TRUST_CONFIG } from './trust.types.js';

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
