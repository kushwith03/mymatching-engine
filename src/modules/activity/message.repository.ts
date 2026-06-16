import db from '../../database/knex.js';
import { ActivityMessage } from './message.types.js';

export const getOrCreateRoom = async (
  type: 'ACTIVITY' | 'GROUP' | 'CLUB' | 'DM' | 'VETTING',
  referenceId: string,
): Promise<string> => {
  const room = await db('chat_rooms').where({ type, reference_id: referenceId }).first();

  if (room) {
    return room.id;
  }

  const [newRoom] = await db('chat_rooms')
    .insert({ type, reference_id: referenceId })
    .returning('*');
  return newRoom.id;
};

export const create = async (data: {
  room_id: string;
  user_id: string;
  content: string;
}): Promise<ActivityMessage> => {
  const [message] = await db('chat_messages').insert(data).returning('*');

  const fullMessage = await db('chat_messages')
    .join('chat_rooms', 'chat_messages.room_id', 'chat_rooms.id')
    .join('users', 'chat_messages.user_id', 'users.id')
    .select(
      'chat_messages.*',
      'chat_rooms.reference_id as activity_id',
      'users.display_name',
      'users.username',
      'users.profile_photo_url',
    )
    .where({ 'chat_messages.id': message.id })
    .first();

  return fullMessage;
};

export const findById = async (id: string): Promise<ActivityMessage | null> => {
  return await db('chat_messages')
    .join('chat_rooms', 'chat_messages.room_id', 'chat_rooms.id')
    .select('chat_messages.*', 'chat_rooms.reference_id as activity_id')
    .where({ 'chat_messages.id': id })
    .first();
};

export const listByRoom = async (roomId: string, limit = 50): Promise<ActivityMessage[]> => {
  return await db('chat_messages')
    .join('chat_rooms', 'chat_messages.room_id', 'chat_rooms.id')
    .join('users', 'chat_messages.user_id', 'users.id')
    .select(
      'chat_messages.*',
      'chat_rooms.reference_id as activity_id',
      'users.display_name',
      'users.username',
      'users.profile_photo_url',
    )
    .where({ 'chat_messages.room_id': roomId })
    .whereNull('chat_messages.deleted_at')
    .orderBy('chat_messages.is_pinned', 'desc')
    .orderBy('chat_messages.created_at', 'asc')
    .limit(limit);
};

export const update = async (id: string, content: string): Promise<ActivityMessage> => {
  const [updated] = await db('chat_messages')
    .where({ id })
    .update({ content, updated_at: new Date() })
    .returning('*');

  const fullMessage = await db('chat_messages')
    .join('chat_rooms', 'chat_messages.room_id', 'chat_rooms.id')
    .join('users', 'chat_messages.user_id', 'users.id')
    .select(
      'chat_messages.*',
      'chat_rooms.reference_id as activity_id',
      'users.display_name',
      'users.username',
      'users.profile_photo_url',
    )
    .where({ 'chat_messages.id': id })
    .first();

  return fullMessage;
};

export const setPinned = async (id: string, is_pinned: boolean): Promise<void> => {
  await db('chat_messages').where({ id }).update({ is_pinned, updated_at: new Date() });
};

export const softDelete = async (id: string): Promise<void> => {
  await db('chat_messages').where({ id }).update({ deleted_at: new Date() });
};
