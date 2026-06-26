import db from '../../database/knex.js';
import { Friendship, FriendshipStatus, FriendProfile } from './friend.types.js';

const getOrderedPair = (userA: string, userB: string) => {
  return userA < userB ? [userA, userB] : [userB, userA];
};

export const getFriendship = async (userA: string, userB: string): Promise<Friendship | null> => {
  const [user_id_1, user_id_2] = getOrderedPair(userA, userB);
  return db('friendships').where({ user_id_1, user_id_2 }).first();
};

export const createFriendship = async (
  userA: string,
  userB: string,
  action_user_id: string,
  status: FriendshipStatus = 'PENDING',
): Promise<Friendship> => {
  const [user_id_1, user_id_2] = getOrderedPair(userA, userB);
  const [friendship] = await db('friendships')
    .insert({
      user_id_1,
      user_id_2,
      status,
      action_user_id,
    })
    .returning('*');
  return friendship;
};

export const updateFriendshipStatus = async (
  id: string,
  status: FriendshipStatus,
  action_user_id: string,
): Promise<Friendship | null> => {
  const [friendship] = await db('friendships')
    .where({ id })
    .update({ status, action_user_id, updated_at: db.fn.now() })
    .returning('*');
  return friendship || null;
};

export const deleteFriendship = async (userA: string, userB: string): Promise<void> => {
  const [user_id_1, user_id_2] = getOrderedPair(userA, userB);
  
  await db.transaction(async (trx) => {
    await trx('friendships').where({ user_id_1, user_id_2 }).del();
    
    // Archive any DM chat rooms between these two users
    const referenceId = `${user_id_1}_${user_id_2}`;
    await trx('chat_rooms')
      .where({ type: 'DM', reference_string: referenceId })
      .update({ status: 'ARCHIVED', updated_at: trx.fn.now() });
  });
};

export const getUserFriends = async (
  userId: string,
  status: FriendshipStatus = 'ACCEPTED',
): Promise<FriendProfile[]> => {
  // Query friends where user is either user_id_1 or user_id_2 and join with users table
  const friends = await db('friendships as f')
    .join('users as u', function () {
      this.on('u.id', '=', 'f.user_id_1')
        .andOn('u.id', '!=', db.raw('?', [userId]))
        .orOn('u.id', '=', 'f.user_id_2')
        .andOn('u.id', '!=', db.raw('?', [userId]));
    })
    .where(function () {
      this.where('f.user_id_1', userId).orWhere('f.user_id_2', userId);
    })
    .andWhere('f.status', status)
    .select(
      'u.id as user_id',
      'u.display_name',
      'u.username',
      'u.profile_photo_url',
      'u.reliability_score',
      'u.identity_tier',
      'f.status',
      'f.created_at',
    )
    .orderBy('f.created_at', 'desc');

  return friends;
};

export const getFriendRequests = async (userId: string): Promise<FriendProfile[]> => {
  // Requests received: user is involved, status is PENDING, but action_user_id is NOT the user
  const requests = await db('friendships as f')
    .join('users as u', 'u.id', 'f.action_user_id')
    .where(function () {
      this.where('f.user_id_1', userId).orWhere('f.user_id_2', userId);
    })
    .andWhere('f.status', 'PENDING')
    .andWhere('f.action_user_id', '!=', userId)
    .select(
      'u.id as user_id',
      'u.display_name',
      'u.username',
      'u.profile_photo_url',
      'u.reliability_score',
      'u.identity_tier',
      'f.status',
      'f.created_at',
    )
    .orderBy('f.created_at', 'desc');

  return requests;
};

export const getMutualFriends = async (userA: string, userB: string): Promise<FriendProfile[]> => {
  // Mutual friends are users who have ACCEPTED friendship with both userA and userB
  const mutuals = await db.raw(
    `
    WITH friends_of_a AS (
      SELECT CASE WHEN user_id_1 = ? THEN user_id_2 ELSE user_id_1 END AS friend_id
      FROM friendships
      WHERE (user_id_1 = ? OR user_id_2 = ?) AND status = 'ACCEPTED'
    ),
    friends_of_b AS (
      SELECT CASE WHEN user_id_1 = ? THEN user_id_2 ELSE user_id_1 END AS friend_id
      FROM friendships
      WHERE (user_id_1 = ? OR user_id_2 = ?) AND status = 'ACCEPTED'
    )
    SELECT u.id as user_id, u.display_name, u.username, u.profile_photo_url, u.reliability_score, u.identity_tier
    FROM users u
    JOIN friends_of_a fa ON u.id = fa.friend_id
    JOIN friends_of_b fb ON u.id = fb.friend_id
  `,
    [userA, userA, userA, userB, userB, userB],
  );

  return mutuals.rows || mutuals; // handle different pg versions/drivers returning .rows
};
