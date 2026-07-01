import db from '../../database/knex.js';
import { redisClient } from '../../database/redis.js';

export interface User {
  id: string;
  username: string | null;
  display_name: string | null;
  phone_number: string | null;
  primary_email: string | null;
  profile_photo_url: string | null;
  city: string | null;
  reliability_score: number | null;
  completed_activities_count: number;
  host_rating: number | null;
  participant_rating: number | null;
  no_show_count: number;
  late_cancel_count: number;
  identity_tier: number;
  interests?: string[] | null;
  bio?: string | null;
  gender?: string | null;
  languages?: string[];
  active_intents?: string[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  connection_preferences?: Record<string, any>;
  username_changed_at: Date | null;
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

import * as userRepository from './user.repository.js';
import {
  UserReport,
  UserBlock,
  CreateReportDTO,
  UpdateUniversalProfileDTO,
  UpdateIntentsDTO,
} from './user.types.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const findByPhoneNumber = async (phoneNumber: string, trx?: any): Promise<User | null> => {
  const connection = trx || db;
  const user = await connection('users')
    .where({ phone_number: phoneNumber })
    .whereNull('deleted_at')
    .first();
  return user || null;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const findByPrimaryEmail = async (email: string, trx?: any): Promise<User | null> => {
  const connection = trx || db;
  const user = await connection('users')
    .where({ primary_email: email })
    .whereNull('deleted_at')
    .first();
  return user || null;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const findByUsername = async (username: string, trx?: any): Promise<User | null> => {
  const connection = trx || db;
  const user = await connection('users')
    .whereRaw('LOWER(username) = ?', [username.toLowerCase()])
    .whereNull('deleted_at')
    .first();
  return user || null;
};

export const searchUsers = async (currentUserId: string, query: string, limit?: number) => {
  return userRepository.searchGlobalUsers(currentUserId, query, limit);
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const findById = async (id: string, trx?: any): Promise<User | null> => {
  const connection = trx || db;
  const user = await connection('users').where({ id }).whereNull('deleted_at').first();
  return user || null;
};

/**
 * Cached fetch for high-traffic real-time paths (e.g. messaging)
 */
export const getUserBasicProfileCached = async (id: string) => {
  const cacheKey = `user_basic:${id}`;
  if (redisClient.isOpen) {
    const cached = await redisClient.get(cacheKey);
    if (cached) return JSON.parse(cached);
  }

  const user = await db('users')
    .where({ id })
    .select('display_name', 'username', 'profile_photo_url')
    .first();

  if (user && redisClient.isOpen) {
    await redisClient.setEx(cacheKey, 3600, JSON.stringify(user)); // Cache for 1 hour
  }

  return user;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const exists = async (id: string, trx?: any): Promise<boolean> => {
  const connection = trx || db;
  const user = await connection('users').where({ id }).whereNull('deleted_at').select('id').first();
  return !!user;
};

export interface CreateUserParams {
  phoneNumber?: string | null;
  primaryEmail?: string | null;
  displayName?: string | null;
  username?: string | null;
  interests?: string[] | null;
  profilePhotoUrl?: string | null;
  passwordHash?: string | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const create = async (params: CreateUserParams, trx?: any): Promise<User> => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const payload: any = {};
  if (params.phoneNumber) payload.phone_number = params.phoneNumber;
  if (params.primaryEmail) payload.primary_email = params.primaryEmail;
  if (params.displayName) payload.display_name = params.displayName;
  if (params.profilePhotoUrl) payload.profile_photo_url = params.profilePhotoUrl;
  if (params.interests) payload.interests = JSON.stringify(params.interests);
  if (params.passwordHash) payload.password_hash = params.passwordHash;

  if (params.username) {
    const isAvailable = await isUsernameAvailable(params.username);
    if (!isAvailable) {
      throw new Error('USERNAME_TAKEN');
    }
    payload.username = params.username;
  } else if (params.displayName) {
    payload.username = await generateUniqueUsername(params.displayName, trx);
  }

  const connection = trx || db;
  const [user] = await connection('users').insert(payload).returning('*');
  return user;
};

export const update = async (
  id: string,
  updates: Partial<User>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trx?: any,
): Promise<User | null> => {
  const connection = trx || db;
  const [user] = await connection('users')
    .where({ id })
    .update({ ...updates, updated_at: new Date() })
    .returning('*');
  return user || null;
};

/**
 * Normalizes and generates a unique username from a display name.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const generateUniqueUsername = async (displayName: string, trx?: any): Promise<string> => {
  const connection = trx || db;

  // 1. Normalize: lowercase, replace spaces/special with underscores
  let baseUsername = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_{2,}/g, '_')
    .substring(0, 25);

  if (baseUsername.length < 3) baseUsername = 'user_' + baseUsername;

  let username = baseUsername;
  let attempts = 0;
  let exists = true;

  while (exists && attempts < 10) {
    const existing = await connection('users').whereRaw('LOWER(username) = ?', [username]).first();

    if (!existing) {
      exists = false;
    } else {
      attempts++;
      username = `${baseUsername}_${Math.floor(Math.random() * 1000)}`;
    }
  }

  return username;
};

export const isUsernameAvailable = async (username: string): Promise<boolean> => {
  const user = await findByUsername(username);
  return !user;
};

// --- Identity Repository Methods ---

export const findIdentity = async (
  provider: string,
  providerId: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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

// --- Trust & Safety Service Methods ---

export const reportUser = async (
  reporterId: string,
  data: CreateReportDTO,
): Promise<UserReport> => {
  return userRepository.createReport(reporterId, data);
};

export const blockUser = async (userId: string, blockedUserId: string): Promise<UserBlock> => {
  return userRepository.createBlock(userId, blockedUserId);
};

export const unblockUser = async (userId: string, blockedUserId: string): Promise<number> => {
  return userRepository.removeBlock(userId, blockedUserId);
};

export const listBlockedUsers = async (userId: string): Promise<UserBlock[]> => {
  return userRepository.listBlocks(userId);
};

export const isUserBlocked = async (userId: string, targetUserId: string): Promise<boolean> => {
  return userRepository.isBlocked(userId, targetUserId);
};

export const updateUniversalProfile = async (
  userId: string,
  data: UpdateUniversalProfileDTO,
): Promise<User | null> => {
  return update(userId, data as Partial<User>);
};

export const toggleIntents = async (
  userId: string,
  data: UpdateIntentsDTO,
): Promise<User | null> => {
  const existing = await findById(userId);
  if (!existing) return null;

  const updates: Partial<User> = {};
  if (data.active_intents !== undefined) {
    updates.active_intents = data.active_intents;
  }
  if (data.connection_preferences !== undefined) {
    updates.connection_preferences = {
      ...(existing.connection_preferences || {}),
      ...data.connection_preferences,
    };
  }
  return update(userId, updates);
};
