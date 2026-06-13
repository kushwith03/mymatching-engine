import db from '../../database/knex.js';
import { UserReport, UserBlock, CreateReportDTO } from './user.types.js';

export const createReport = async (reporterId: string, data: CreateReportDTO): Promise<UserReport> => {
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
  return db('user_blocks')
    .where({ user_id: userId, blocked_user_id: blockedUserId })
    .del();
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
