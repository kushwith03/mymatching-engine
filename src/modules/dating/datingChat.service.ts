import db from '../../database/knex.js';
import { io } from '../../socket.js';
import * as datingMatchRepository from './datingMatch.repository.js';
import * as userService from '../user/user.service.js';
import { queueNotification } from '../notification/notification.service.js';
import { NotificationType } from '../notification/notification.types.js';
import { notificationQueue } from '../../workers/notification.queue.js';
import logger from '../../utils/logger.js';

export class DatingChatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DatingChatError';
  }
}

/**
 * Robust queued push notification dispatcher interfacing with BullMQ background workers
 * for asynchronous delivery (FCM/APNS) with retry mechanisms.
 */
export const triggerPushNotificationHook = async (
  recipientId: string,
  title: string,
  body: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata: any,
) => {
  try {
    await notificationQueue.add(
      'send-push-notification',
      { recipientId, title, body, metadata, timestamp: new Date().toISOString() },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: true,
      },
    );
    logger.info(`[PUSH QUEUED] Enqueued push for ${recipientId} | Title: "${title}"`);
  } catch (error) {
    logger.error(`[PUSH ERROR] Failed to enqueue push notification for ${recipientId}:`, error);
  }
};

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

export const getDatingMessages = async (
  roomId: string,
  userId: string,
  limit = 20,
  before?: string,
) => {
  const member = await db('chat_members').where({ room_id: roomId, user_id: userId }).first();
  if (!member) {
    throw new DatingChatError('Unauthorized: Not a member of this chat room.');
  }

  let query = db('chat_messages as cm')
    .join('users as u', 'cm.user_id', 'u.id')
    .leftJoin('message_read_receipts as mrr', 'cm.id', 'mrr.message_id')
    .where('cm.room_id', roomId)
    .whereNull('cm.deleted_at')
    .select(
      'cm.*',
      'u.display_name',
      'u.username',
      'u.profile_photo_url',
      'mrr.status as read_status',
      'mrr.read_at',
      'mrr.delivered_at',
    );

  if (before) {
    query = query.where('cm.created_at', '<', before);
  }

  const messages = await query.orderBy('cm.created_at', 'desc').limit(limit);
  messages.reverse(); // Chronological order

  // Automatically mark unread messages from partner as SEEN
  await markRoomAsSeen(roomId, userId);

  return messages;
};

export const postDatingMessage = async (
  roomId: string,
  userId: string,
  content: string,
  messageType = 'text',
  attachmentUrl?: string,
) => {
  const member = await db('chat_members')
    .join('chat_rooms', 'chat_members.room_id', 'chat_rooms.id')
    .where({ 'chat_members.room_id': roomId, 'chat_members.user_id': userId })
    .select('chat_members.*', 'chat_rooms.status as room_status')
    .first();

  if (!member) {
    throw new DatingChatError('Unauthorized: Not a member of this chat room.');
  }

  if (member.room_status === 'ARCHIVED') {
    throw new DatingChatError('This conversation is archived.');
  }

  const [message] = await db('chat_messages')
    .insert({
      room_id: roomId,
      user_id: userId,
      content,
      message_type: messageType,
      attachment_url: attachmentUrl || null,
    })
    .returning('*');

  const senderUser = await userService.getUserBasicProfileCached(userId);
  const fullPayload = {
    ...message,
    display_name: senderUser?.display_name || 'User',
    username: senderUser?.username,
    profile_photo_url: senderUser?.profile_photo_url,
    read_status: 'DELIVERED',
  };

  // Broadcast real-time message
  io.to(`room_${roomId}`).emit('new_message', fullPayload);

  // Find partner recipient
  const partnerMember = await db('chat_members')
    .where({ room_id: roomId })
    .whereNot({ user_id: userId })
    .first();

  if (partnerMember) {
    const recipientId = partnerMember.user_id;

    // Record initial DELIVERED receipt
    await db('message_read_receipts')
      .insert({
        message_id: message.id,
        user_id: recipientId,
        status: 'DELIVERED',
        delivered_at: new Date(),
      })
      .onConflict(['message_id', 'user_id'])
      .ignore();

    // Notify partner via persistent notification queue
    await queueNotification({
      recipient_id: recipientId,
      actor_id: userId,
      type: NotificationType.DATING_MESSAGE,
      title: `New message from ${senderUser?.display_name || 'your match'}`,
      body: messageType === 'image' ? '[Image Attachment]' : content.slice(0, 60),
      metadata: { roomId, matchId: member.reference_id },
    });

    // Fire push notification hook
    await triggerPushNotificationHook(
      recipientId,
      `New message from ${senderUser?.display_name || 'your match'}`,
      messageType === 'image' ? 'Sent a photo' : content,
      { roomId },
    );
  }

  return fullPayload;
};

export const markRoomAsSeen = async (roomId: string, userId: string) => {
  const unreadMessages = await db('chat_messages')
    .where({ room_id: roomId })
    .whereNot({ user_id: userId })
    .whereNull('deleted_at')
    .select('id');

  if (unreadMessages.length === 0) return;

  const now = new Date();
  for (const msg of unreadMessages) {
    await db('message_read_receipts')
      .insert({
        message_id: msg.id,
        user_id: userId,
        status: 'SEEN',
        delivered_at: now,
        read_at: now,
      })
      .onConflict(['message_id', 'user_id'])
      .merge({ status: 'SEEN', read_at: now });
  }

  io.to(`room_${roomId}`).emit('messages_seen', {
    roomId,
    userId,
    seenAt: now.toISOString(),
  });
};

export const getUnreadDatingCount = async (userId: string): Promise<number> => {
  const rooms = await db('chat_members')
    .join('chat_rooms', 'chat_members.room_id', 'chat_rooms.id')
    .where('chat_members.user_id', userId)
    .where('chat_rooms.type', 'DATING')
    .select('chat_rooms.id');

  if (rooms.length === 0) return 0;
  const roomIds = rooms.map((r) => r.id);

  const unreadRow = await db('chat_messages as cm')
    .leftJoin('message_read_receipts as mrr', function () {
      this.on('cm.id', '=', 'mrr.message_id').andOnVal('mrr.user_id', '=', userId);
    })
    .whereIn('cm.room_id', roomIds)
    .whereNot('cm.user_id', userId)
    .whereNull('cm.deleted_at')
    .where(function () {
      this.whereNull('mrr.status').orWhereNot('mrr.status', 'SEEN');
    })
    .count('cm.id as count')
    .first();

  return parseInt((unreadRow?.count as string) || '0', 10);
};
