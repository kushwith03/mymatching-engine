import db from '../../database/knex.js';
import { ActivityMessage } from './message.types.js';

const buildFullMessageQuery = () => {
  return db('chat_messages as cm')
    .join('chat_rooms as cr', 'cm.room_id', 'cr.id')
    .join('users as u', 'cm.user_id', 'u.id')
    .leftJoin('chat_messages as rcm', 'cm.reply_to_id', 'rcm.id')
    .leftJoin('users as ru', 'rcm.user_id', 'ru.id')
    .select(
      'cm.*',
      'cr.reference_id as activity_id',
      'u.display_name',
      'u.username',
      'u.profile_photo_url',
      'rcm.content as reply_to_content',
      'ru.display_name as reply_to_display_name',
    );
};

export const getRoomByReference = async (
  type: 'ACTIVITY' | 'GROUP' | 'CLUB' | 'DM' | 'VETTING',
  referenceId: string,
) => {
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    referenceId,
  );
  if (isUUID) {
    return await db('chat_rooms').where({ type, reference_id: referenceId }).first();
  } else {
    return await db('chat_rooms').where({ type, reference_string: referenceId }).first();
  }
};

export const reactivateRoom = async (roomId: string): Promise<void> => {
  await db('chat_rooms')
    .where({ id: roomId })
    .update({ status: 'ACTIVE', updated_at: db.fn.now() });
};

export const getOrCreateRoom = async (
  type: 'ACTIVITY' | 'GROUP' | 'CLUB' | 'DM' | 'VETTING',
  referenceId: string,
): Promise<string> => {
  const room = await getRoomByReference(type, referenceId);

  if (room) {
    return room.id;
  }

  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    referenceId,
  );
  const insertData: any = { type };
  if (isUUID) {
    insertData.reference_id = referenceId;
  } else {
    insertData.reference_string = referenceId;
  }

  const [newRoom] = await db('chat_rooms').insert(insertData).returning('*');
  return newRoom.id;
};

export const create = async (data: {
  room_id: string;
  user_id: string;
  content: string;
  reply_to_id?: string | null;
}): Promise<ActivityMessage> => {
  const [message] = await db('chat_messages').insert(data).returning('*');

  const fullMessage = await buildFullMessageQuery().where({ 'cm.id': message.id }).first();

  return fullMessage;
};

export const findById = async (id: string): Promise<ActivityMessage | null> => {
  const msg = await buildFullMessageQuery().where({ 'cm.id': id }).first();
  if (msg && msg.deleted_at) {
    msg.content = "";
  }
  return msg;
};

export const listByRoom = async (roomId: string, limit = 50): Promise<ActivityMessage[]> => {
  const messages = await buildFullMessageQuery()
    .where({ 'cm.room_id': roomId })
    .orderBy('cm.is_pinned', 'desc')
    .orderBy('cm.created_at', 'asc')
    .limit(limit);
    
  return messages.map((msg: any) => {
    if (msg.deleted_at) {
      msg.content = "";
    }
    return msg;
  });
};

export const update = async (id: string, content: string): Promise<ActivityMessage> => {
  await db('chat_messages').where({ id }).update({ content, updated_at: new Date() });

  const fullMessage = await buildFullMessageQuery().where({ 'cm.id': id }).first();

  return fullMessage;
};

export const setPinned = async (id: string, is_pinned: boolean): Promise<void> => {
  await db('chat_messages').where({ id }).update({ is_pinned, updated_at: new Date() });
};

export const softDelete = async (id: string): Promise<void> => {
  await db('chat_messages').where({ id }).update({ deleted_at: new Date() });
};
