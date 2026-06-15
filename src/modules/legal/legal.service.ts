import db from '../../database/knex.js';
import logger from '../../utils/logger.js';

export const getUserAgreements = async (userId: string) => {
  return db('user_agreements')
    .where('user_id', userId)
    .select('policy_id', 'policy_version', 'accepted_at');
};

export const recordAgreements = async (
  userId: string,
  policyIds: string[],
  ipAddress?: string,
  userAgent?: string,
) => {
  const policies = await db('policies').whereIn('id', policyIds);

  if (policies.length !== policyIds.length) {
    throw new Error('Some policy IDs are invalid.');
  }

  const agreements = policies.map((policy) => ({
    user_id: userId,
    policy_id: policy.id,
    policy_version: policy.version,
    ip_address: ipAddress,
    user_agent: userAgent,
  }));

  await db('user_agreements')
    .insert(agreements)
    .onConflict(['user_id', 'policy_id', 'policy_version'])
    .ignore();
};

export const getMissingRequiredAgreements = async (userId: string) => {
  // Get all active GLOBAL_REQUIRED policies
  const requiredPolicies = await db('policies').where({
    is_active: true,
    policy_scope: 'GLOBAL_REQUIRED',
  });

  // Get user's current agreements
  const userAgreements = await db('user_agreements').where('user_id', userId);

  // Check if user has accepted the latest version of each required policy
  const missingPolicies = requiredPolicies.filter((policy) => {
    const hasAcceptedLatest = userAgreements.some(
      (ua) => ua.policy_id === policy.id && ua.policy_version === policy.version,
    );
    return !hasAcceptedLatest;
  });

  return missingPolicies;
};
