import db from '../../database/knex.js';
import { ActivityMessage, CreateMessageDTO } from './message.types.js';

export const create = async (data: CreateMessageDTO): Promise<ActivityMessage> => {
  const [message] = await db('activity_messages')
    .insert(data)
    .returning('*');
  return message;
};

export const findById = async (id: string): Promise<ActivityMessage | null> => {
  return await db('activity_messages').where({ id }).first();
};

export const listByActivity = async (activityId: string, limit = 50): Promise<ActivityMessage[]> => {
  return await db('activity_messages')
    .join('users', 'activity_messages.user_id', 'users.id')
    .select(
      'activity_messages.*',
      'users.display_name',
      'users.username',
      'users.profile_photo_url'
    )
    .where({ 'activity_messages.activity_id': activityId })
    .whereNull('activity_messages.deleted_at')
    .orderBy('activity_messages.is_pinned', 'desc')
    .orderBy('activity_messages.created_at', 'asc')
    .limit(limit);
};

export const update = async (id: string, content: string): Promise<ActivityMessage> => {
  const [updated] = await db('activity_messages')
    .where({ id })
    .update({ content, updated_at: new Date() })
    .returning('*');
  return updated;
};

export const setPinned = async (id: string, is_pinned: boolean): Promise<void> => {
  await db('activity_messages')
    .where({ id })
    .update({ is_pinned, updated_at: new Date() });
};

export const softDelete = async (id: string): Promise<void> => {
  await db('activity_messages')
    .where({ id })
    .update({ deleted_at: new Date() });
};
