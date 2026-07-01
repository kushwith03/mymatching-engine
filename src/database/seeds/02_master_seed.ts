import type { Knex } from 'knex';
import { faker } from '@faker-js/faker';
import { generateUsers, generateClubs, generatePastDate } from '../utils/seed_helpers.js';
import { generateActivitiesAndParticipations } from '../utils/seed_activities_helpers.js';
import { generateCommunications } from '../utils/seed_communications_helpers.js';

export async function seed(knex: Knex): Promise<void> {
  console.log('Starting dynamic seed generation...');

  console.log('Truncating existing data (Resetting sequences)...');
  await knex.raw(`
    TRUNCATE TABLE 
      notifications, reviews, attendance, activity_participants, 
      chat_messages, chat_members, chat_rooms, 
      club_feed_posts, club_members, clubs, activities, 
      gamification_profiles, friendships, demand_signals, users 
    RESTART IDENTITY CASCADE;
  `);

  const users = await generateUsers(knex, 150);
  const clubs = await generateClubs(knex, 20, users);

  console.log('Generating Club Memberships and Chats...');
  const clubMembers = [];
  const chatMembers = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const chatRoomsToInsert = clubs.map((club: any) => ({ type: 'CLUB', reference_id: club.id }));
  const chatRooms = await knex('chat_rooms').insert(chatRoomsToInsert).returning('*');

  for (let i = 0; i < clubs.length; i++) {
    const club = clubs[i];
    const room = chatRooms[i];

    clubMembers.push({
      club_id: club.id,
      user_id: club.owner_id,
      role: 'OWNER',
      status: 'APPROVED',
    });
    chatMembers.push({ room_id: room.id, user_id: club.owner_id, role: 'OWNER' });

    const memberCount = faker.number.int({ min: 10, max: 30 });
    const selectedUsers = faker.helpers.arrayElements(users, Math.min(memberCount, users.length));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const user of selectedUsers as any[]) {
      if (user.id === club.owner_id) continue;
      const status = club.is_private
        ? faker.helpers.arrayElement(['PENDING', 'APPROVED', 'APPROVED'])
        : 'APPROVED';
      clubMembers.push({ club_id: club.id, user_id: user.id, role: 'MEMBER', status });
      if (status === 'APPROVED') {
        chatMembers.push({ room_id: room.id, user_id: user.id, role: 'MEMBER' });
      }
    }
  }
  await knex('club_members').insert(clubMembers).onConflict(['club_id', 'user_id']).ignore();

  const activities = await generateActivitiesAndParticipations(knex, 150, users, clubs);

  console.log('Generating Participations, Attendance & Reviews...');
  const participationsToInsert = [];
  const attendanceToInsert = [];
  const reviewsToInsert = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const activityChatRooms = activities.map((a: any) => ({ type: 'ACTIVITY', reference_id: a.id }));
  const activityRooms = await knex('chat_rooms').insert(activityChatRooms).returning('*');

  for (let i = 0; i < activities.length; i++) {
    const activity = activities[i];
    const room = activityRooms[i];
    chatMembers.push({ room_id: room.id, user_id: activity.host_id, role: 'OWNER' });

    const participantsCount = faker.number.int({ min: 1, max: activity.max_participants + 5 });
    const selectedUsers = faker.helpers.arrayElements(
      users,
      Math.min(participantsCount, users.length),
    );
    let approvedCount = 0;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const user of selectedUsers as any[]) {
      if (user.id === activity.host_id) continue;

      let pStatus = 'PENDING';
      if (approvedCount >= activity.max_participants) {
        pStatus = 'WAITLISTED';
      } else {
        pStatus = faker.helpers.arrayElement(['APPROVED', 'APPROVED', 'APPROVED', 'REJECTED']);
        // Ensure completed/cancelled activities have confirmed participants without exceeding max
        if (activity.status === 'COMPLETED' || activity.status === 'CANCELLED') {
          pStatus = 'APPROVED';
        }
      }

      if (pStatus === 'APPROVED') approvedCount++;

      participationsToInsert.push({
        activity_id: activity.id,
        user_id: user.id,
        status: pStatus,
        message: faker.datatype.boolean() ? faker.lorem.sentence() : null,
        created_at: generatePastDate(1, 10),
      });

      if (pStatus === 'APPROVED') {
        chatMembers.push({ room_id: room.id, user_id: user.id, role: 'MEMBER' });

        if (activity.status === 'COMPLETED') {
          const outcome = faker.helpers.arrayElement([
            'HOST_CONFIRMED',
            'HOST_CONFIRMED',
            'HOST_CONFIRMED',
            'ABSENT',
          ]);
          attendanceToInsert.push({
            activity_id: activity.id,
            user_id: user.id,
            status: outcome,
            host_verified: outcome === 'HOST_CONFIRMED',
            created_at: new Date(activity.end_time.getTime() + 60 * 60 * 1000),
          });

          if (outcome === 'HOST_CONFIRMED' && faker.datatype.boolean()) {
            reviewsToInsert.push({
              activity_id: activity.id,
              reviewer_id: user.id,
              reviewee_id: activity.host_id,
              review_type: 'PARTICIPANT_REVIEWING_HOST',
              rating: faker.number.int({ min: 3, max: 5 }),
              comment: faker.lorem.sentence(),
              is_visible: true,
            });
          }
        }
      }
    }
    await knex('activities').where({ id: activity.id }).update({ approved_count: approvedCount });
  }

  const chunkSize = 1000;
  for (let i = 0; i < participationsToInsert.length; i += chunkSize) {
    await knex('activity_participants')
      .insert(participationsToInsert.slice(i, i + chunkSize))
      .onConflict(['activity_id', 'user_id'])
      .ignore();
  }
  for (let i = 0; i < chatMembers.length; i += chunkSize) {
    await knex('chat_members')
      .insert(chatMembers.slice(i, i + chunkSize))
      .onConflict(['room_id', 'user_id'])
      .ignore();
  }
  if (attendanceToInsert.length > 0) {
    for (let i = 0; i < attendanceToInsert.length; i += chunkSize) {
      await knex('attendance')
        .insert(attendanceToInsert.slice(i, i + chunkSize))
        .onConflict(['activity_id', 'user_id'])
        .ignore();
    }
  }
  if (reviewsToInsert.length > 0) {
    for (let i = 0; i < reviewsToInsert.length; i += chunkSize) {
      await knex('reviews').insert(reviewsToInsert.slice(i, i + chunkSize));
    }
  }

  await generateCommunications(knex, clubs, chatRooms, activityRooms, chatMembers);

  console.log('Seed Generation Complete! 🚀');
}
