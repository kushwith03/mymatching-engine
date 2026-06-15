import db from '../../database/knex.js';
import * as messageRepository from '../activity/message.repository.js';
import { ActivityMessage } from '../activity/message.types.js';

export const getOrCreateDmRoom = async (user1Id: string, user2Id: string): Promise<string> => {
  // Sort IDs to ensure consistency
  const sortedIds = [user1Id, user2Id].sort();
  const referenceId = `${sortedIds[0]}_${sortedIds[1]}`;

  const roomId = await messageRepository.getOrCreateRoom('DM', referenceId);

  // Ensure members exist
  await db('chat_members')
    .insert([
      { room_id: roomId, user_id: user1Id },
      { room_id: roomId, user_id: user2Id },
    ])
    .onConflict(['room_id', 'user_id'])
    .ignore();

  return roomId;
};

export const listDms = async (userId: string) => {
  // Get all DM rooms the user is part of
  const rooms = await db('chat_members')
    .join('chat_rooms', 'chat_members.room_id', 'chat_rooms.id')
    .where('chat_members.user_id', userId)
    .where('chat_rooms.type', 'DM')
    .select('chat_rooms.id', 'chat_rooms.reference_id');

  const dmThreads = [];

  for (const room of rooms) {
    // Determine the other user's ID
    const [id1, id2] = room.reference_id.split('_');
    const otherUserId = id1 === userId ? id2 : id1;

    const otherUser = await db('users')
      .where({ id: otherUserId })
      .select('id', 'username', 'display_name', 'profile_photo_url')
      .first();

    // Get latest message
    const latestMessage = await db('chat_messages')
      .where({ room_id: room.id })
      .orderBy('created_at', 'desc')
      .first();

    dmThreads.push({
      room_id: room.id,
      other_user: otherUser,
      latest_message: latestMessage,
    });
  }

  // Sort by latest message
  return dmThreads.sort((a, b) => {
    if (!a.latest_message) return 1;
    if (!b.latest_message) return -1;
    return (
      new Date(b.latest_message.created_at).getTime() -
      new Date(a.latest_message.created_at).getTime()
    );
  });
};
