import db from '../../database/knex.js';
import * as messageRepository from './message.repository.js';
import * as activityService from './activity.service.js';
import * as participationService from '../participation/participation.service.js';
import * as userService from '../user/user.service.js';
import * as notificationService from '../notification/notification.service.js';
import { NotificationType } from '../notification/notification.types.js';
import { ActivityMessage } from './message.types.js';
import { io } from '../../socket.js';

export const listMessages = async (
  activityId: string,
  userId: string,
): Promise<{ messages: ActivityMessage[]; roomId: string }> => {
  const activity = await activityService.findById(activityId);
  if (!activity) throw new Error('Activity not found');

  // Permission: Host or Approved Participant
  const isHost = activity.host_id === userId;
  const participation = await participationService.findByActivityAndUser(activityId, userId);
  const isApproved = participation?.status === 'APPROVED';

  if (!isHost && !isApproved) {
    throw new Error(
      'Unauthorized: Only hosts and approved participants can view coordination messages.',
    );
  }

  const room = await messageRepository.getOrCreateRoom('ACTIVITY', activityId);
  const messages = await messageRepository.listByRoom(room);
  return { messages, roomId: room };
};

export const postMessage = async (
  activityId: string,
  userId: string,
  content: string,
  replyToId?: string | null,
): Promise<ActivityMessage> => {
  if (content.length < 3 || content.length > 500) {
    throw new Error('Message must be between 3 and 500 characters.');
  }

  const activity = await activityService.findById(activityId);
  if (!activity) throw new Error('Activity not found');

  if (['COMPLETED', 'CANCELLED'].includes(activity.status)) {
    throw new Error('Board is read-only for completed or cancelled activities.');
  }

  // Permission: Host or Approved Participant
  const isHost = activity.host_id === userId;
  const participation = await participationService.findByActivityAndUser(activityId, userId);
  const isApproved = participation?.status === 'APPROVED';

  if (!isHost && !isApproved) {
    throw new Error(
      'Unauthorized: Only hosts and approved participants can post coordination messages.',
    );
  }

  const room = await messageRepository.getOrCreateRoom('ACTIVITY', activityId);
  const message = await messageRepository.create({
    room_id: room,
    user_id: userId,
    content: content.trim(),
    reply_to_id: replyToId,
  });

  // Run real-time events and notifications in the background to prevent API latency
  (async () => {
    try {
      const senderUser = await userService.getUserBasicProfileCached(userId);
      const socketPayload = {
        ...message,
        display_name: senderUser?.display_name,
        username: senderUser?.username,
        profile_photo_url: senderUser?.profile_photo_url,
      };

      io.to(`room_${room}`).emit('new_message', socketPayload);

      // Notifications
      if (isHost) {
        // Notify all approved participants
        const participants = await participationService.listByActivity(activityId);
        const approvedParticipants = participants.filter((p) => p.status === 'APPROVED');

        for (const p of approvedParticipants) {
          await notificationService.createNotification({
            recipient_id: p.user_id,
            actor_id: userId,
            activity_id: activityId,
            type: NotificationType.COORDINATION_UPDATE,
            title: 'Activity Update',
            body: `Host ${senderUser?.display_name || 'A user'} posted a new instruction for "${activity.title}".`,
          });
        }
      } else {
        // Participant post: Notify host only
        await notificationService.createNotification({
          recipient_id: activity.host_id,
          actor_id: userId,
          activity_id: activityId,
          type: NotificationType.COORDINATION_UPDATE,
          title: 'Message from Participant',
          body: `${senderUser?.display_name || 'A user'} posted a message in "${activity.title}".`,
        });
      }
    } catch (error) {
      console.error('Background task error (postMessage):', error);
    }
  })();

  return message;
};

export const editMessage = async (
  messageId: string,
  userId: string,
  content: string,
): Promise<ActivityMessage> => {
  const message = await messageRepository.findById(messageId);
  if (!message) throw new Error('Message not found');

  if (message.user_id !== userId) {
    throw new Error('Unauthorized: Only the author can edit this message.');
  }

  const activity = await activityService.findById(message.activity_id);
  if (!activity || ['COMPLETED', 'CANCELLED'].includes(activity.status)) {
    throw new Error('Cannot edit messages for inactive activities.');
  }

  // 5-minute window
  const diffMs = Date.now() - new Date(message.created_at).getTime();
  if (diffMs > 5 * 60 * 1000) {
    throw new Error('Edit window closed (5 minutes elapsed).');
  }

  return await messageRepository.update(messageId, content.trim());
};

export const deleteMessage = async (messageId: string, userId: string): Promise<void> => {
  const message = await messageRepository.findById(messageId);
  if (!message) throw new Error('Message not found');

  const activity = await activityService.findById(message.activity_id);
  if (!activity) throw new Error('Activity not found');

  // Permission: Host or Author
  const isHost = activity.host_id === userId;
  const isAuthor = message.user_id === userId;

  if (!isHost && !isAuthor) {
    throw new Error('Unauthorized: Only the host or author can delete this message.');
  }

  await messageRepository.softDelete(messageId);
  
  const socketModule = await import('../../socket.js');
  socketModule.io.to(`room_${message.room_id}`).emit('message_deleted', messageId);
};

export const togglePin = async (
  messageId: string,
  userId: string,
  isPinned: boolean,
): Promise<void> => {
  const message = await messageRepository.findById(messageId);
  if (!message) throw new Error('Message not found');

  const activity = await activityService.findById(message.activity_id);
  if (!activity) throw new Error('Activity not found');

  if (activity.host_id !== userId) {
    throw new Error('Unauthorized: Only the host can pin messages.');
  }

  if (['COMPLETED', 'CANCELLED'].includes(activity.status)) {
    throw new Error('Cannot pin messages for inactive activities.');
  }

  await messageRepository.setPinned(messageId, isPinned);
};
