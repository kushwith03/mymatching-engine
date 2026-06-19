import db from '../../database/knex.js';
import * as clubRepo from './club.repository.js';

export const listClubs = async (filters: { category?: string; city?: string; query?: string }, limit = 20, offset = 0) => {
  return clubRepo.listClubs(filters, limit, offset);
};

export const getClubByIdOrSlug = async (idOrSlug: string) => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidRegex.test(idOrSlug)) {
    return clubRepo.findClubById(idOrSlug);
  }
  return clubRepo.findClubBySlug(idOrSlug);
};

export const listMembers = async (clubId: string) => {
  return clubRepo.listMembers(clubId);
};

export const getFeedPosts = async (clubId: string, userId?: string, limit = 20, offset = 0) => {
  const club = await clubRepo.findClubById(clubId);
  if (!club) {
    throw new Error('Club not found');
  }

  if (club.is_private) {
    if (!userId) {
      throw new Error('Private club feed. Unauthorized.');
    }
    const member = await clubRepo.getMember(clubId, userId);
    if (!member || member.status !== 'APPROVED') {
      throw new Error('Private club feed. Not an approved member.');
    }
  }

  return clubRepo.getFeedPosts(clubId, limit, offset);
};

export const getClubActivities = async (clubId: string, limit: number = 20) => {
  return clubRepo.getClubActivities(clubId, limit);
};

export const getUserClubs = async (userId: string) => {
  return clubRepo.getUserClubs(userId);
};

export const getRecommendedClubs = async (userId: string, limit = 10) => {
  // 1. Get user interests
  const user = await db('users').where({ id: userId }).first();
  const interests = user?.interests || [];

  // 2. Query clubs matching user interests
  let query = db('clubs')
    .select('clubs.*')
    .select(
      db('club_members')
        .count('user_id')
        .whereRaw('club_members.club_id = clubs.id')
        .where('club_members.status', 'APPROVED')
        .as('member_count')
    )
    .where({ deleted_at: null });

  if (interests.length > 0) {
    query = query.orderByRaw(`
      CASE 
        WHEN category IN (${interests.map((_: any) => '?').join(',')}) THEN 1
        ELSE 0
      END DESC
    `, interests);
  }

  // Fallback to member count sorting
  return query.orderBy('member_count', 'desc').limit(limit);
};
