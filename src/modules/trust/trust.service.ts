import db from '../../database/knex.js';
import { TrustTier, TRUST_CONFIG, UserTrustProfile } from './trust.types.js';
import * as trustRepository from './trust.repository.js';
import * as scoreService from './trust.score.service.js';
import * as tierService from './trust.tier.service.js';

export const calculateTier = (score: number, activitiesCount: number): TrustTier => {
  return tierService.calculateTier(score, activitiesCount);
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const logTrustEvent = async (params: any) => {
  return await scoreService.logTrustEvent(params);
};

import * as friendRepository from '../friend/friend.repository.js';

export const getTrustProfile = async (
  userId: string,
  currentUserId?: string,
): Promise<
  UserTrustProfile & {
    phone_number: boolean;
    display_name: string;
    username: string;
    created_at: string;
    mutual_friends_count?: number;
    friendship_status?: string | null;
  }
> => {
  const user = await db('users').where({ id: userId }).first();
  if (!user) throw new Error('User not found');

  // Always recalculate on fetch for the dashboard to prevent stale "cumulative" states
  const identityTier = await tierService.recalculateIdentityTier(userId);

  const score = parseFloat(user.reliability_score || TRUST_CONFIG.DEFAULT_SCORE);
  const activitiesCount = parseInt(user.completed_activities_count);

  const attendanceRate =
    activitiesCount > 0
      ? (activitiesCount / (activitiesCount + parseInt(user.no_show_count))) * 100
      : 100;

  let mutual_friends_count = 0;
  let friendship_status: string | null = null;

  if (currentUserId && currentUserId !== userId) {
    const mutuals = await friendRepository.getMutualFriends(currentUserId, userId);
    mutual_friends_count = mutuals.length;

    const friendship = await friendRepository.getFriendship(currentUserId, userId);
    friendship_status = friendship ? friendship.status : null;
  }

  return {
    id: user.id,
    reliability_score: score,
    tier: calculateTier(score, activitiesCount),
    completed_activities_count: activitiesCount,
    no_show_count: parseInt(user.no_show_count),
    late_cancel_count: parseInt(user.late_cancel_count),
    attendance_rate: Math.round(attendanceRate),
    identity_tier: identityTier,
    phone_number: !!user.phone_number,
    display_name: user.display_name,
    username: user.username,
    created_at: user.created_at,
    ...(currentUserId && currentUserId !== userId
      ? { mutual_friends_count, friendship_status }
      : {}),
  };
};

export const getTrustProfileByUsername = async (username: string, currentUserId?: string) => {
  const user = await db('users').whereRaw('LOWER(username) = ?', [username.toLowerCase()]).first();
  if (!user) throw new Error('User not found');
  return await getTrustProfile(user.id, currentUserId);
};

export const getTrustHistory = async (userId: string, limit = 50) => {
  return await trustRepository.getHistory(userId, limit);
};

export const getMyOutcomes = async (userId: string) => {
  return await db('attendance_outcomes')
    .join('activities', 'attendance_outcomes.activity_id', '=', 'activities.id')
    .select('attendance_outcomes.*', 'activities.title as activity_title')
    .where({ user_id: userId })
    .orderBy('attendance_outcomes.created_at', 'desc');
};
