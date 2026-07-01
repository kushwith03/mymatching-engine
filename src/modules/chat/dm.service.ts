import db from '../../database/knex.js';
import * as messageRepository from '../activity/message.repository.js';
import * as friendRepository from '../friend/friend.repository.js';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { ActivityMessage } from '../activity/message.types.js';

export class DmError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DmError';
  }
}

export const getOrCreateDmRoom = async (user1Id: string, user2Id: string): Promise<string> => {
  // Ensure users are friends before allowing DM room creation
  const friendship = await friendRepository.getFriendship(user1Id, user2Id);
  if (!friendship || friendship.status !== 'ACCEPTED') {
    throw new DmError('You can only send 1:1 messages to approved friends.');
  }

  // Sort IDs to ensure consistency
  const sortedIds = [user1Id, user2Id].sort();
  const referenceId = `${sortedIds[0]}_${sortedIds[1]}`;

  let roomId: string;
  const existingRoom = await messageRepository.getRoomByReference('DM', referenceId);

  if (existingRoom) {
    roomId = existingRoom.id;
    if (existingRoom.status === 'ARCHIVED') {
      await messageRepository.reactivateRoom(roomId);
    }
  } else {
    roomId = await messageRepository.getOrCreateRoom('DM', referenceId);
  }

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
  // Get all DM and VETTING rooms the user is part of
  const rooms = await db('chat_members')
    .join('chat_rooms', 'chat_members.room_id', 'chat_rooms.id')
    .where('chat_members.user_id', userId)
    .whereIn('chat_rooms.type', ['DM', 'VETTING'])
    .select(
      'chat_rooms.id',
      'chat_rooms.reference_id',
      'chat_rooms.reference_string',
      'chat_rooms.type',
    );

  const dmThreads = [];

  for (const room of rooms) {
    // Find the other member in the room
    const otherMember = await db('chat_members')
      .where({ room_id: room.id })
      .whereNot({ user_id: userId })
      .first();

    if (!otherMember) continue;

    const otherUser = await db('users')
      .where({ id: otherMember.user_id })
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
