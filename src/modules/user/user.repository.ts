import db from '../../database/knex.js';
import { UserReport, UserBlock, CreateReportDTO } from './user.types.js';

export const createReport = async (
  reporterId: string,
  data: CreateReportDTO,
): Promise<UserReport> => {
  const [report] = await db('user_reports')
    .insert({
      reporter_id: reporterId,
      reported_user_id: data.reported_user_id,
      activity_id: data.activity_id || null,
      category: data.category,
      reason: data.reason,
    })
    .returning('*');
  return report;
};

export const createBlock = async (userId: string, blockedUserId: string): Promise<UserBlock> => {
  const [block] = await db('user_blocks')
    .insert({
      user_id: userId,
      blocked_user_id: blockedUserId,
    })
    .onConflict(['user_id', 'blocked_user_id'])
    .ignore()
    .returning('*');
  return block;
};

export const removeBlock = async (userId: string, blockedUserId: string): Promise<number> => {
  return db('user_blocks').where({ user_id: userId, blocked_user_id: blockedUserId }).del();
};

export const listBlocks = async (userId: string): Promise<UserBlock[]> => {
  return db('user_blocks').where({ user_id: userId });
};

export const isBlocked = async (userId: string, targetUserId: string): Promise<boolean> => {
  const block = await db('user_blocks')
    .where({ user_id: userId, blocked_user_id: targetUserId })
    .first();
  return !!block;
};

export const searchGlobalUsers = async (
  currentUserId: string,
  searchQuery: string,
  limit: number = 20
) => {
  const query = `
    SELECT 
      u.id as user_id, 
      u.display_name, 
      u.username, 
      u.profile_photo_url, 
      u.reliability_score, 
      u.identity_tier, 
      f.status as friendship_status,
      f.action_user_id as friendship_action_user_id
    FROM users u
    LEFT JOIN friendships f ON (f.user_id_1 = u.id AND f.user_id_2 = ?) OR (f.user_id_2 = u.id AND f.user_id_1 = ?)
    WHERE u.id != ?
      AND (u.username ILIKE ? OR u.display_name ILIKE ?)
      AND u.deleted_at IS NULL
    ORDER BY u.reliability_score DESC NULLS LAST
    LIMIT ?
  `;
  const likeQuery = `%${searchQuery}%`;
  const result = await db.raw(query, [currentUserId, currentUserId, currentUserId, likeQuery, likeQuery, limit]);
  return result.rows || result;
};
