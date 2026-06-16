import { jest } from '@jest/globals';
import { redisClient } from '../database/redis.js';
import {
  sendFriendRequest,
  acceptFriendRequest,
  removeFriend,
  getFriends,
  getMutualFriends,
} from '../modules/friend/friend.service.js';
import * as userRepository from '../modules/user/user.repository.js';
import db from '../database/knex.js';

describe('Friend Service', () => {
  let userAId: string;
  let userBId: string;
  let userCId: string;

  beforeAll(async () => {
    // Clear out existing test users or clean up after
    await db('friendships').del();
    await db('users').del();

    const [uA] = await db('users')
      .insert({
        phone_number: '+10000000001',
        display_name: 'User A',
      })
      .returning('*');

    const [uB] = await db('users')
      .insert({
        phone_number: '+10000000002',
        display_name: 'User B',
      })
      .returning('*');

    const [uC] = await db('users')
      .insert({
        phone_number: '+10000000003',
        display_name: 'User C',
      })
      .returning('*');

    userAId = uA.id;
    userBId = uB.id;
    userCId = uC.id;
  });

  afterAll(async () => {
    await db('friendships').del();
    await db('users').del();
    await db.destroy();
    try {
      await redisClient.disconnect();
    } catch (err) {}
  });

  afterEach(async () => {
    await db('friendships').del();
  });

  it('should allow user A to send a request to user B', async () => {
    const friendship = await sendFriendRequest(userAId, userBId);
    expect(friendship).toBeDefined();
    expect(friendship.status).toBe('PENDING');
  });

  it("should allow user B to accept user A's request", async () => {
    await sendFriendRequest(userAId, userBId);
    const accepted = await acceptFriendRequest(userBId, userAId);

    expect(accepted.status).toBe('ACCEPTED');

    const friendsA = await getFriends(userAId);
    expect(friendsA).toHaveLength(1);
    expect(friendsA[0].user_id).toBe(userBId);

    const friendsB = await getFriends(userBId);
    expect(friendsB).toHaveLength(1);
    expect(friendsB[0].user_id).toBe(userAId);
  });

  it('should identify mutual friends correctly', async () => {
    // A and B are friends
    await sendFriendRequest(userAId, userBId);
    await acceptFriendRequest(userBId, userAId);

    // C and B are friends
    await sendFriendRequest(userCId, userBId);
    await acceptFriendRequest(userBId, userCId);

    // A and C should have B as a mutual friend
    const mutuals = await getMutualFriends(userAId, userCId);
    expect(mutuals).toHaveLength(1);
    expect(mutuals[0].user_id).toBe(userBId);
  });

  it('should throw an error if A sends a request to A', async () => {
    await expect(sendFriendRequest(userAId, userAId)).rejects.toThrow('CANNOT_BEFRIEND_SELF');
  });

  it('should delete friendship', async () => {
    await sendFriendRequest(userAId, userBId);
    await acceptFriendRequest(userBId, userAId);

    await removeFriend(userAId, userBId);

    const friendsA = await getFriends(userAId);
    expect(friendsA).toHaveLength(0);
  });
});
