import db from '../../database/knex.js';
import { UserIdentity } from './user.service.js';

export const findIdentity = async (
  provider: string,
  providerId: string,
  trx?: any,
): Promise<UserIdentity | null> => {
  const connection = trx || db;
  const identity = await connection('user_identities')
    .where({ provider, provider_id: providerId })
    .first();
  return identity || null;
};

export const linkIdentity = async (
  userId: string,
  provider: string,
  providerId: string,
  providerEmail?: string | null,
  trx?: any,
): Promise<UserIdentity> => {
  const connection = trx || db;
  const [identity] = await connection('user_identities')
    .insert({
      user_id: userId,
      provider,
      provider_id: providerId,
      provider_email: providerEmail || null,
    })
    .returning('*');
  return identity;
};
