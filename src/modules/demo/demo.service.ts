import db from '../../database/knex.js';
import * as userService from '../user/user.service.js';
import logger from '../../utils/logger.js';
import { redisClient } from '../../database/redis.js';
import { generateDemoUsers } from './demoUsers.generator.js';
import { generateDemoGroups } from './demoGroups.generator.js';
import { generateDemoActivities } from './demoActivities.generator.js';
import { generateDemoChats } from './demoChats.generator.js';
import { generateDemoDating } from './demoDating.generator.js';

export const generateDemoData = async (adminUsername: string) => {
  const adminUser = await userService.findByUsername(adminUsername);
  if (!adminUser) {
    throw new Error('Admin user not found. Cannot generate demo data.');
  }

  return await db.transaction(async (trx) => {
    // 1. Create Users
    const fakeUserIds = await generateDemoUsers(trx, adminUser.id);
    
    // 2. Create Groups
    await generateDemoGroups(trx, adminUser.id, fakeUserIds);

    // 3. Create Activities
    const insertedActivities = await generateDemoActivities(trx, adminUser.id, fakeUserIds);

    // 4 & 5. Create Chats and Notifications
    await generateDemoChats(trx, adminUser.id, fakeUserIds, insertedActivities);

    // 6 & 7. Create Dating Matches, Chats, and Mystery Challenges
    const datingData = await generateDemoDating(trx, adminUser.id, fakeUserIds);

    // 8. Clear Redis Cache
    if (redisClient.isOpen) {
      try {
        const keys = await redisClient.keys('dating:discovery:*');
        if (keys.length > 0) await redisClient.del(keys);
      } catch (e) {}
    }

    logger.info(`Demo data successfully generated for ${adminUsername}`);
    return { 
      success: true, 
      fakeUsersCount: fakeUserIds.length, 
      groupsCount: 2, 
      activitiesCount: 3, 
      datingMatchesCount: datingData.datingMatchesCount, 
      mysteryChallengesCount: datingData.mysteryChallengesCount 
    };
  });
};

export const removeDemoData = async () => {
  return await db.transaction(async (trx) => {
    logger.info('Removing all demo data...');

    await trx('notifications').where({ is_sample_data: true }).del();
    await trx('chat_messages').where({ is_sample_data: true }).del();
    await trx('chat_rooms').where({ is_sample_data: true }).del();

    // Group memberships will cascade when group/user deletes, but we can't easily mark intermediate tables.
    // Instead we rely on ON DELETE CASCADE.
    await trx('activity_participants').where({ is_sample_data: true }).del();
    await trx('activities').where({ is_sample_data: true }).del();

    await trx('groups').where({ is_sample_data: true }).del();

    const sampleUsers = await trx('users').where({ is_sample_data: true }).select('id');
    const sampleUserIds = sampleUsers.map((u) => u.id);
    if (sampleUserIds.length > 0) {
      await trx('dating_matches')
        .whereIn('sender_id', sampleUserIds)
        .orWhereIn('receiver_id', sampleUserIds)
        .del();
    }

    await trx('users').where({ is_sample_data: true }).del();

    if (redisClient.isOpen) {
      try {
        const keys = await redisClient.keys('dating:discovery:*');
        if (keys.length > 0) await redisClient.del(keys);
      } catch (e) {}
    }

    logger.info('Demo data removed successfully.');
    return { success: true };
  });
};
