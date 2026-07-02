import db from '../../database/knex.js';
import * as userService from '../user/user.service.js';
import logger from '../../utils/logger.js';
import { ActivityCategory } from '../activity/activity.types.js';
import { redisClient } from '../../database/redis.js';

export const generateDemoData = async (adminUsername: string) => {
  const adminUser = await userService.findByUsername(adminUsername);
  if (!adminUser) {
    throw new Error('Admin user not found. Cannot generate demo data.');
  }

  return await db.transaction(async (trx) => {
    // Ensure admin user has dating intent and location initialized for discovery
    const adminIntents = adminUser.active_intents || [];
    const updatedAdminIntents = adminIntents.includes('DATING') ? adminIntents : [...adminIntents, 'DATING'];
    await trx('users').where({ id: adminUser.id }).update({
      active_intents: updatedAdminIntents,
      last_known_location: db.raw(`ST_SetSRID(ST_MakePoint(77.6245, 12.9352), 4326)::geography`),
    });

    // 1. Create fake participants with nearby GPS coordinates around Bangalore
    const bangaloreCoords = [
      [77.6345, 12.9452], // Koramangala nearby
      [77.6411, 12.9784], // Indiranagar
      [77.6096, 12.9756], // MG Road
      [77.6412, 12.9141], // HSR Layout
      [77.7499, 12.9698], // Whitefield
      [77.5946, 12.9716], // Cubbon Park
      [77.5806, 12.9308], // Jayanagar
      [77.5913, 12.9172], // JP Nagar
      [77.6771, 12.9279], // Bellandur
      [77.5505, 13.0012], // Malleshwaram
    ];

    const fakeUsers = [];
    for (let i = 1; i <= 10; i++) {
      const [{ id }] = await trx('users')
        .insert({
          username: `demo_user_${i}_${Date.now()}`,
          display_name: `Demo User ${i}`,
          phone_number: `+91000000${Date.now().toString().slice(-4)}${i.toString().padStart(2, '0')}`,
          primary_email: `demo${i}_${Date.now()}@example.com`,
          reliability_score: 4.5 + (i % 5) * 0.08,
          completed_activities_count: 10 + i,
          identity_tier: 1,
          is_sample_data: true,
          gender: i % 2 === 0 ? 'FEMALE' : 'MALE',
          bio: `Hey! I love outdoor adventures, tennis, and casual coffee meetups. Excited to meet verified people on MyMatching!`,
          active_intents: ['DATING', 'SPORTS', 'EVENTS'],
          last_known_location: db.raw(`ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography`, [
            bangaloreCoords[i - 1][0],
            bangaloreCoords[i - 1][1],
          ]),
          connection_preferences: JSON.stringify({
            interested_in: ['MALE', 'FEMALE'],
            min_age_preference: 18,
            max_age_preference: 50,
            max_distance_km: 25,
            min_required_rs: 3.5,
            is_mystery_opt_in: true,
            community_guidelines_accepted: true,
            age_confirmed: true,
          }),
        })
        .returning('id');
      fakeUsers.push(id);
    }

    // 2. Create Groups
    const group1 = await trx('groups')
      .insert({
        name: 'Bangalore Badminton Club',
        description: 'A club for badminton enthusiasts in Bangalore.',
        is_private: false,
        is_sample_data: true,
      })
      .returning('id');
    const group2 = await trx('groups')
      .insert({
        name: 'Weekend Trekkers',
        description: 'We hike every weekend!',
        is_private: false,
        is_sample_data: true,
      })
      .returning('id');

    // Add memberships
    await trx('group_memberships').insert([
      { group_id: group1[0].id, user_id: adminUser.id, role: 'ADMIN' },
      { group_id: group1[0].id, user_id: fakeUsers[0], role: 'MEMBER' },
      { group_id: group2[0].id, user_id: adminUser.id, role: 'MEMBER' },
      { group_id: group2[0].id, user_id: fakeUsers[1], role: 'ADMIN' },
    ]);

    // 3. Create Activities
    const now = new Date();
    const activities = [
      {
        host_id: adminUser.id,
        title: 'Morning Badminton Match',
        description: 'Need 2 more players for a doubles match.',
        category: 'INDOOR',
        venue_name: 'Koramangala Indoor Stadium',
        venue_locality: 'Koramangala',
        max_participants: 4,
        start_time: new Date(now.getTime() + 2 * 60 * 60 * 1000), // 2 hours from now
        end_time: new Date(now.getTime() + 4 * 60 * 60 * 1000),
        status: 'OPEN',
        is_urgent: true,
        urgent_at: new Date(),
        location_point: db.raw(`ST_SetSRID(ST_MakePoint(77.5946, 12.9716), 4326)::geography`), // Bangalore roughly
        is_sample_data: true,
      },
      {
        host_id: fakeUsers[0],
        title: 'Weekend Nandi Hills Trek',
        description: 'Early morning trek to catch the sunrise.',
        category: 'OUTDOOR',
        venue_name: 'Nandi Hills Base',
        venue_locality: 'Chikkaballapur',
        max_participants: 10,
        start_time: new Date(now.getTime() + 24 * 60 * 60 * 1000), // tomorrow
        end_time: new Date(now.getTime() + 28 * 60 * 60 * 1000),
        status: 'OPEN',
        is_sample_data: true,
        location_point: db.raw(`ST_SetSRID(ST_MakePoint(77.6836, 13.3702), 4326)::geography`), // Nandi Hills
      },
      {
        host_id: adminUser.id,
        title: 'Tech Startup Coffee Meet',
        description: 'Casual networking for founders and devs.',
        category: 'INDOOR',
        venue_name: 'Third Wave Coffee',
        venue_locality: 'Indiranagar',
        max_participants: 6,
        start_time: new Date(now.getTime() + 48 * 60 * 60 * 1000),
        end_time: new Date(now.getTime() + 50 * 60 * 60 * 1000),
        status: 'OPEN',
        is_sample_data: true,
        location_point: db.raw(`ST_SetSRID(ST_MakePoint(77.6256, 12.9348), 4326)::geography`), // Indiranagar
      },
    ];

    const insertedActivities = await trx('activities').insert(activities).returning('*');

    // Add participations
    await trx('activity_participants').insert([
      {
        activity_id: insertedActivities[0].id,
        user_id: fakeUsers[0],
        status: 'APPROVED',
        is_sample_data: true,
      },
      {
        activity_id: insertedActivities[0].id,
        user_id: fakeUsers[1],
        status: 'PENDING',
        is_sample_data: true,
      },
      {
        activity_id: insertedActivities[1].id,
        user_id: adminUser.id,
        status: 'APPROVED',
        is_sample_data: true,
      },
      {
        activity_id: insertedActivities[2].id,
        user_id: fakeUsers[2],
        status: 'APPROVED',
        is_sample_data: true,
      },
    ]);

    // 4. Create Chat Rooms and Messages for Activities
    for (const act of insertedActivities) {
      const [room] = await trx('chat_rooms')
        .insert({
          type: 'ACTIVITY',
          reference_id: act.id,
          is_sample_data: true,
        })
        .returning('id');

      await trx('chat_members').insert([
        { room_id: room.id, user_id: act.host_id, joined_at: new Date() },
        {
          room_id: room.id,
          user_id: act.host_id === adminUser.id ? fakeUsers[0] : adminUser.id,
          joined_at: new Date(),
        },
      ]);

      await trx('chat_messages').insert([
        {
          room_id: room.id,
          user_id: act.host_id,
          content: 'Hey everyone, looking forward to this!',
          is_sample_data: true,
        },
        {
          room_id: room.id,
          user_id: act.host_id === adminUser.id ? fakeUsers[0] : adminUser.id,
          content: 'Me too! See you there.',
          is_sample_data: true,
        },
      ]);
    }

    // 5. Create Notifications
    await trx('notifications').insert([
      {
        recipient_id: adminUser.id,
        type: 'JOIN_REQUEST_APPROVED',
        title: 'Request Approved',
        body: 'You are in for Weekend Nandi Hills Trek!',
        metadata: { activity_id: insertedActivities[1].id },
        is_sample_data: true,
      },
      {
        recipient_id: adminUser.id,
        type: 'NEW_JOIN_REQUEST',
        title: 'New Join Request',
        body: 'Demo User 2 wants to join your Badminton Match.',
        metadata: { activity_id: insertedActivities[0].id, request_id: 'fake-request' },
        is_sample_data: true,
      },
    ]);

    // 6. Create Dating Matches and Dating Chat Rooms
    const datingMatches = await trx('dating_matches').insert([
      {
        sender_id: fakeUsers[0],
        receiver_id: adminUser.id,
        status: 'ACCEPTED',
        is_mystery: false,
      },
      {
        sender_id: adminUser.id,
        receiver_id: fakeUsers[1],
        status: 'ACCEPTED',
        is_mystery: false,
      },
      {
        sender_id: adminUser.id,
        receiver_id: fakeUsers[2],
        status: 'ACCEPTED',
        is_mystery: true,
      },
      {
        sender_id: fakeUsers[3],
        receiver_id: adminUser.id,
        status: 'ACCEPTED',
        is_mystery: true,
      },
    ]).returning('*');

    for (const dMatch of datingMatches) {
      const partnerId = dMatch.sender_id === adminUser.id ? dMatch.receiver_id : dMatch.sender_id;
      const [dRoom] = await trx('chat_rooms')
        .insert({
          type: 'DATING',
          reference_id: dMatch.id,
          is_sample_data: true,
        })
        .returning('id');

      await trx('chat_members').insert([
        { room_id: dRoom.id, user_id: adminUser.id, joined_at: new Date() },
        { room_id: dRoom.id, user_id: partnerId, joined_at: new Date() },
      ]);

      await trx('chat_messages').insert([
        {
          room_id: dRoom.id,
          user_id: partnerId,
          content: dMatch.is_mystery 
            ? 'Excited to embark on this Mystery Challenge with you! ✨' 
            : 'Hey! Loved your profile. Up for coffee or badminton this weekend? 💕',
          is_sample_data: true,
        },
        {
          room_id: dRoom.id,
          user_id: adminUser.id,
          content: dMatch.is_mystery 
            ? 'Me too! Can not wait to unlock the clues! 🕵️‍♀️☕' 
            : 'Hey! Thanks 😊 Absolutely, badminton sounds awesome!',
          is_sample_data: true,
        },
      ]);
    }

    // 7. Seed Mystery Challenges
    const activeMysteryMatch = datingMatches[2];
    const [activeChallenge] = await trx('mystery_challenges').insert({
      match_id: activeMysteryMatch.id,
      title: 'Secret Artisan Coffee Crawl',
      curator_notes: 'A curated 3-stage coffee adventure across Indiranagar.',
      total_stages: 3,
      current_stage: 1,
      category: 'COFFEE',
      status: 'ACTIVE',
      sender_accepted: true,
      receiver_accepted: true,
      reveal_stage: 'BLUR_20',
    }).returning('id');

    await trx('challenge_stages').insert([
      {
        challenge_id: activeChallenge.id,
        stage_number: 1,
        title: 'Clue 1: The Neon Roastery',
        hint_description: 'Find the artisanal café with the blue neon coffee cup near 100 Feet Road.',
        status: 'UNLOCKED',
        secret_location: trx.raw('ST_SetSRID(ST_MakePoint(77.6413, 12.9716), 4326)::geography'),
      },
      {
        challenge_id: activeChallenge.id,
        stage_number: 2,
        title: 'Clue 2: The Cinnamon Secret',
        hint_description: 'Ask the barista for the signature cinnamon honey cold brew.',
        status: 'LOCKED',
        secret_location: trx.raw('ST_SetSRID(ST_MakePoint(77.6420, 12.9720), 4326)::geography'),
      },
      {
        challenge_id: activeChallenge.id,
        stage_number: 3,
        title: 'Clue 3: Rooftop Rendezvous',
        hint_description: 'Head up the spiral staircase to table #4 under the fairy lights.',
        status: 'LOCKED',
        secret_location: trx.raw('ST_SetSRID(ST_MakePoint(77.6425, 12.9725), 4326)::geography'),
      },
    ]);

    const pendingMysteryMatch = datingMatches[3];
    const [pendingChallenge] = await trx('mystery_challenges').insert({
      match_id: pendingMysteryMatch.id,
      title: 'Sunset Rooftop Dinner Mystery',
      curator_notes: 'A surprise dinner mystery curated for foodies!',
      total_stages: 3,
      current_stage: 1,
      category: 'DINNER',
      status: 'INVITATION_PENDING',
      sender_accepted: true,
      receiver_accepted: false,
      reveal_stage: 'BLUR_20',
    }).returning('id');

    await trx('challenge_stages').insert([
      {
        challenge_id: pendingChallenge.id,
        stage_number: 1,
        title: 'Clue 1: The Hidden Garden',
        hint_description: 'Look for the Mediterranean restaurant entrance covered in ivy leaves.',
        status: 'LOCKED',
        secret_location: trx.raw('ST_SetSRID(ST_MakePoint(77.6350, 12.9600), 4326)::geography'),
      },
      {
        challenge_id: pendingChallenge.id,
        stage_number: 2,
        title: 'Clue 2: The Chef Secret Menu',
        hint_description: 'Mention the secret phrase "Starlight Special" to your server.',
        status: 'LOCKED',
        secret_location: trx.raw('ST_SetSRID(ST_MakePoint(77.6355, 12.9605), 4326)::geography'),
      },
      {
        challenge_id: pendingChallenge.id,
        stage_number: 3,
        title: 'Clue 3: Dessert & Reveal',
        hint_description: 'Enjoy dessert on the private terrace overlooking the city.',
        status: 'LOCKED',
        secret_location: trx.raw('ST_SetSRID(ST_MakePoint(77.6360, 12.9610), 4326)::geography'),
      },
    ]);

    if (redisClient.isOpen) {
      try {
        const keys = await redisClient.keys('dating:discovery:*');
        if (keys.length > 0) await redisClient.del(keys);
      } catch (e) {}
    }

    logger.info(`Demo data successfully generated for ${adminUsername}`);
    return { success: true, fakeUsersCount: fakeUsers.length, groupsCount: 2, activitiesCount: 3, datingMatchesCount: 4, mysteryChallengesCount: 2 };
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
