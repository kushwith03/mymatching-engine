import db from '../../database/knex.js';

export interface User {
  id: string;
  phone_number: string | null;
  primary_email: string | null;
  display_name: string | null;
  profile_photo_url: string | null;
  city: string | null;
  reliability_score: number | null;
  completed_activities_count: number;
  host_rating: number | null;
  participant_rating: number | null;
  no_show_count: number;
  late_cancel_count: number;
  identity_tier: number;
  created_at: Date;
  updated_at: Date;
}

export interface UserIdentity {
  id: string;
  user_id: string;
  provider: string;
  provider_id: string;
  provider_email: string | null;
  created_at: Date;
}

export const findByPhoneNumber = async (phoneNumber: string): Promise<User | null> => {
  const user = await db('users').where({ phone_number: phoneNumber }).whereNull('deleted_at').first();
  return user || null;
};

export const findByPrimaryEmail = async (email: string): Promise<User | null> => {
  const user = await db('users').where({ primary_email: email }).whereNull('deleted_at').first();
  return user || null;
};

export const findById = async (id: string): Promise<User | null> => {
  const user = await db('users').where({ id }).whereNull('deleted_at').first();
  return user || null;
};

export const create = async (phoneNumber?: string | null, primaryEmail?: string | null, displayName?: string | null, profilePhotoUrl?: string | null, trx?: any): Promise<User> => {
  const payload: any = {};
  if (phoneNumber) payload.phone_number = phoneNumber;
  if (primaryEmail) payload.primary_email = primaryEmail;
  if (displayName) payload.display_name = displayName;
  if (profilePhotoUrl) payload.profile_photo_url = profilePhotoUrl;

  const connection = trx || db;
  const [user] = await connection('users')
    .insert(payload)
    .returning('*');
  return user;
};

export const update = async (id: string, updates: Partial<User>, trx?: any): Promise<User | null> => {
  const connection = trx || db;
  const [user] = await connection('users')
    .where({ id })
    .update({ ...updates, updated_at: new Date() })
    .returning('*');
  return user || null;
};

// --- Identity Repository Methods ---

export const findIdentity = async (provider: string, providerId: string): Promise<UserIdentity | null> => {
  const identity = await db('user_identities')
    .where({ provider, provider_id: providerId })
    .first();
  return identity || null;
};

export const linkIdentity = async (userId: string, provider: string, providerId: string, providerEmail?: string | null, trx?: any): Promise<UserIdentity> => {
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
