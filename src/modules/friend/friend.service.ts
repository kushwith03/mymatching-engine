import * as friendRepository from './friend.repository.js';
import { Friendship, FriendProfile } from './friend.types.js';
import * as notificationService from '../notification/notification.service.js';
import { NotificationType } from '../notification/notification.types.js';
import db from '../../database/knex.js';

export const sendFriendRequest = async (
  senderId: string,
  receiverId: string,
): Promise<Friendship> => {
  if (senderId === receiverId) {
    throw new Error('CANNOT_BEFRIEND_SELF');
  }

  // Check if a relationship already exists
  const existing = await friendRepository.getFriendship(senderId, receiverId);
  if (existing) {
    if (existing.status === 'ACCEPTED') throw new Error('ALREADY_FRIENDS');
    if (existing.status === 'BLOCKED') throw new Error('FRIENDSHIP_BLOCKED');
    if (existing.status === 'PENDING') {
      // If the other person sent it, accept it
      if (existing.action_user_id === receiverId) {
        return acceptFriendRequest(senderId, receiverId);
      }
      throw new Error('REQUEST_ALREADY_SENT');
    }
  }

  const friendship = await friendRepository.createFriendship(
    senderId,
    receiverId,
    senderId,
    'PENDING',
  );

  // Notify the receiver
  const sender = await db('users').where({ id: senderId }).first();
  if (sender) {
    await notificationService.createNotification({
      recipient_id: receiverId,
      type: NotificationType.FRIEND_REQUEST,
      title: 'New Friend Request',
      body: `${sender.display_name} sent you a friend request.`,
    });
  }

  return friendship;
};

export const acceptFriendRequest = async (
  userId: string,
  requesterId: string,
): Promise<Friendship> => {
  const existing = await friendRepository.getFriendship(userId, requesterId);
  if (!existing || existing.status !== 'PENDING') {
    throw new Error('NO_PENDING_REQUEST');
  }

  if (existing.action_user_id === userId) {
    throw new Error('CANNOT_ACCEPT_OWN_REQUEST');
  }

  const friendship = await friendRepository.updateFriendshipStatus(existing.id, 'ACCEPTED', userId);
  if (!friendship) throw new Error('FAILED_TO_ACCEPT_REQUEST');

  // Notify the requester
  const acceptor = await db('users').where({ id: userId }).first();
  if (acceptor) {
    await notificationService.createNotification({
      recipient_id: requesterId,
      type: NotificationType.FRIEND_ACCEPTED,
      title: 'Friend Request Accepted',
      body: `${acceptor.display_name} accepted your friend request!`,
    });
  }

  return friendship;
};

export const removeFriend = async (userId: string, friendId: string): Promise<void> => {
  await friendRepository.deleteFriendship(userId, friendId);
};

export const getFriends = async (userId: string): Promise<FriendProfile[]> => {
  return friendRepository.getUserFriends(userId, 'ACCEPTED');
};

export const getFriendRequests = async (userId: string): Promise<FriendProfile[]> => {
  return friendRepository.getFriendRequests(userId);
};

export const getMutualFriends = async (userA: string, userB: string): Promise<FriendProfile[]> => {
  if (userA === userB) return [];
  return friendRepository.getMutualFriends(userA, userB);
};

export const getFriendshipStatus = async (userA: string, userB: string) => {
  if (userA === userB) return null;
  return friendRepository.getFriendship(userA, userB);
};
