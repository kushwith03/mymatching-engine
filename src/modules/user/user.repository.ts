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
  const likeQuery = `%${searchQuery}%`;
  return db('users as u')
    .leftJoin('friendships as f', function() {
      this.on(function() {
        this.on('f.user_id_1', '=', 'u.id').andOn('f.user_id_2', '=', db.raw('?', [currentUserId]));
      }).orOn(function() {
        this.on('f.user_id_2', '=', 'u.id').andOn('f.user_id_1', '=', db.raw('?', [currentUserId]));
      });
    })
    .where('u.id', '!=', currentUserId)
    .andWhere(function() {
      this.whereILike('u.username', likeQuery).orWhereILike('u.display_name', likeQuery);
    })
    .whereNull('u.deleted_at')
    .select(
      'u.id as user_id',
      'u.display_name',
      'u.username',
      'u.profile_photo_url',
      'u.reliability_score',
      'u.identity_tier',
      'f.status as friendship_status',
      'f.action_user_id as friendship_action_user_id'
    )
    .orderByRaw('u.reliability_score DESC NULLS LAST')
    .limit(limit);
};
