import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import db from '../../database/knex.js';
import logger from '../../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Base path for docs/legal relative to this file
// src/modules/legal/legal.service.ts -> ../../../../docs/legal
const DOCS_BASE_PATH = path.resolve(__dirname, '../../../../docs/legal');

export interface Policy {
  id: string;
  slug: string;
  title: string;
  version: string;
  file_path: string;
  policy_scope: string;
  content?: string;
}

export const getActivePolicies = async (): Promise<Policy[]> => {
  const policies = await db('policies')
    .where('is_active', true)
    .select('id', 'slug', 'title', 'version', 'file_path', 'policy_scope');

  const policiesWithContent = await Promise.all(
    policies.map(async (policy) => {
      try {
        // file_path in DB is relative to project root, e.g. 'docs/legal/TERMS_OF_SERVICE.md'
        // We resolve it relative to the workspace root
        const fullPath = path.resolve(__dirname, '../../../../', policy.file_path);
        const content = await fs.readFile(fullPath, 'utf-8');
        return { ...policy, content };
      } catch (error) {
        logger.error(`Failed to read policy file: ${policy.file_path}`, error);
        return { ...policy, content: 'Error loading policy content.' };
      }
    })
  );

  return policiesWithContent;
};

export const getUserAgreements = async (userId: string) => {
  return db('user_agreements')
    .where('user_id', userId)
    .select('policy_id', 'policy_version', 'accepted_at');
};

export const recordAgreements = async (
  userId: string,
  policyIds: string[],
  ipAddress?: string,
  userAgent?: string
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

  await db('user_agreements').insert(agreements);
};

export const getMissingRequiredAgreements = async (userId: string) => {
  // Get all active GLOBAL_REQUIRED policies
  const requiredPolicies = await db('policies')
    .where({ is_active: true, policy_scope: 'GLOBAL_REQUIRED' });

  // Get user's current agreements
  const userAgreements = await db('user_agreements')
    .where('user_id', userId);

  // Check if user has accepted the latest version of each required policy
  const missingPolicies = requiredPolicies.filter((policy) => {
    const hasAcceptedLatest = userAgreements.some(
      (ua) => ua.policy_id === policy.id && ua.policy_version === policy.version
    );
    return !hasAcceptedLatest;
  });

  return missingPolicies;
};
