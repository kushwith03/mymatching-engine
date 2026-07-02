import db from '../../database/knex.js';
import * as datingMatchRepository from './datingMatch.repository.js';
import { DatingChatError } from './datingChat.errors.js';

export const getOrCreateDatingChatRoom = async (
  matchId: string,
  userId: string,
): Promise<string> => {
  const match = await datingMatchRepository.findMatchById(matchId);
  if (!match) {
    throw new DatingChatError('Match not found.');
  }

  if (match.is_mystery) {
    throw new DatingChatError('This chat service is exclusively for Traditional Dating.');
  }

  if (!['ACCEPTED', 'COMMITTED', 'COMPLETED'].includes(match.status)) {
    throw new DatingChatError('Chat is only available for active mutual connections.');
  }

  if (match.sender_id !== userId && match.receiver_id !== userId) {
    throw new DatingChatError('Unauthorized: You are not a participant in this match.');
  }

  // Find existing room
  const existingRoom = await db('chat_rooms')
    .where({ type: 'DATING', reference_id: matchId })
    .first();

  let roomId: string;
  if (existingRoom) {
    roomId = existingRoom.id;
    if (existingRoom.status === 'ARCHIVED') {
      await db('chat_rooms')
        .where({ id: roomId })
        .update({ status: 'ACTIVE', updated_at: new Date() });
    }
  } else {
    const [newRoom] = await db('chat_rooms')
      .insert({
        type: 'DATING',
        reference_id: matchId,
        status: 'ACTIVE',
      })
      .returning('*');
    roomId = newRoom.id;
  }

  // Ensure both users are members
  await db('chat_members')
    .insert([
      { room_id: roomId, user_id: match.sender_id },
      { room_id: roomId, user_id: match.receiver_id },
    ])
    .onConflict(['room_id', 'user_id'])
    .ignore();

  return roomId;
};

export const listDatingChats = async (userId: string) => {
  const rooms = await db('chat_members')
    .join('chat_rooms', 'chat_members.room_id', 'chat_rooms.id')
    .join('dating_matches', 'chat_rooms.reference_id', 'dating_matches.id')
    .where('chat_members.user_id', userId)
    .where('chat_rooms.type', 'DATING')
    .whereIn('dating_matches.status', ['ACCEPTED', 'COMMITTED', 'COMPLETED'])
    .select(
      'chat_rooms.id as room_id',
      'chat_rooms.reference_id as match_id',
      'dating_matches.status as match_status',
    );

  const chatThreads = [];

  for (const room of rooms) {
    const partnerMember = await db('chat_members')
      .where({ room_id: room.room_id })
      .whereNot({ user_id: userId })
      .first();

    if (!partnerMember) continue;

    const partnerUser = await db('users')
      .where({ id: partnerMember.user_id })
      .select(
        'id',
        'username',
        'display_name',
        'profile_photo_url',
        'reliability_score',
        'identity_tier',
      )
      .first();

    const latestMessage = await db('chat_messages')
      .where({ room_id: room.room_id })
      .whereNull('deleted_at')
      .orderBy('created_at', 'desc')
      .first();

    // Unread count: messages sent by partner not marked SEEN by current user
    const unreadCountRow = await db('chat_messages as cm')
      .leftJoin('message_read_receipts as mrr', function () {
        this.on('cm.id', '=', 'mrr.message_id').andOnVal('mrr.user_id', '=', userId);
      })
      .where('cm.room_id', room.room_id)
      .whereNot('cm.user_id', userId)
      .whereNull('cm.deleted_at')
      .where(function () {
        this.whereNull('mrr.status').orWhereNot('mrr.status', 'SEEN');
      })
      .count('cm.id as count')
      .first();

    const unreadCount = parseInt((unreadCountRow?.count as string) || '0', 10);

    chatThreads.push({
      room_id: room.room_id,
      match_id: room.match_id,
      match_status: room.match_status,
      partner: partnerUser,
      latest_message: latestMessage || null,
      unread_count: unreadCount,
    });
  }

  return chatThreads.sort((a, b) => {
    const timeA = a.latest_message ? new Date(a.latest_message.created_at).getTime() : 0;
    const timeB = b.latest_message ? new Date(b.latest_message.created_at).getTime() : 0;
    return timeB - timeA;
  });
};
