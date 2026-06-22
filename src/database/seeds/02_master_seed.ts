import type { Knex } from 'knex';
import { faker } from '@faker-js/faker';

// Date utility functions relative to execution time
const generateFutureDate = (minDays: number, maxDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() + faker.number.int({ min: minDays, max: maxDays }));
  d.setHours(faker.number.int({ min: 8, max: 20 }), faker.helpers.arrayElement([0, 15, 30, 45]), 0, 0);
  return d;
};

const generatePastDate = (minDays: number, maxDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() - faker.number.int({ min: minDays, max: maxDays }));
  d.setHours(faker.number.int({ min: 8, max: 20 }), faker.helpers.arrayElement([0, 15, 30, 45]), 0, 0);
  return d;
};

export async function seed(knex: Knex): Promise<void> {
  console.log('Starting dynamic seed generation...');

  // 1. TRUNCATE tables safely
  console.log('Truncating existing data (Resetting sequences)...');
  await knex.raw(`
    TRUNCATE TABLE 
      notifications, reviews, attendance, activity_participants, 
      chat_messages, chat_members, chat_rooms, 
      club_feed_posts, club_members, clubs, activities, 
      gamification_profiles, friendships, demand_signals, users 
    RESTART IDENTITY CASCADE;
  `);

  // 2. Users
  console.log('Generating Users...');
  const usersToInsert = Array.from({ length: 150 }).map(() => ({
    phone_number: faker.phone.number({ style: 'international' }) + faker.string.uuid().slice(0, 5),
    display_name: faker.person.fullName(),
    username: faker.internet.username() + faker.string.uuid().slice(0, 5),
    profile_photo_url: faker.image.avatar(),
    city: faker.location.city(),
    identity_tier: faker.helpers.arrayElement([1, 2]),
    reliability_score: faker.number.float({ min: 3.5, max: 5.0, fractionDigits: 1 }),
  }));
  const users = await knex('users').insert(usersToInsert).returning('*');

  // 3. Clubs
  console.log('Generating Clubs...');
  const clubCategories = ['SPORTS', 'INDOOR', 'OUTDOOR', 'SOCIAL', 'TECH', 'ART', 'MUSIC'];
  const clubsToInsert = Array.from({ length: 20 }).map(() => {
    const name = faker.company.name() + ' Club ' + faker.string.uuid().slice(0, 5);
    return {
      name,
      slug: faker.helpers.slugify(name).toLowerCase(),
      description: faker.lorem.paragraph(),
      category: faker.helpers.arrayElement(clubCategories),
      city: faker.location.city(),
      cover_image_url: faker.image.urlLoremFlickr({ category: 'sports', width: 800, height: 400 }),
      logo_url: faker.image.avatar(),
      owner_id: faker.helpers.arrayElement(users).id,
      is_private: faker.datatype.boolean(),
    };
  });
  const clubs = await knex('clubs').insert(clubsToInsert).returning('*');

  // Club Memberships & Chat
  console.log('Generating Club Memberships and Chats...');
  const clubMembers = [];
  const chatMembers = [];
  const chatRoomsToInsert = clubs.map(club => ({ type: 'CLUB', reference_id: club.id }));
  const chatRooms = await knex('chat_rooms').insert(chatRoomsToInsert).returning('*');

  for (let i = 0; i < clubs.length; i++) {
    const club = clubs[i];
    const room = chatRooms[i];

    clubMembers.push({ club_id: club.id, user_id: club.owner_id, role: 'OWNER', status: 'APPROVED' });
    chatMembers.push({ room_id: room.id, user_id: club.owner_id, role: 'OWNER' });

    const memberCount = faker.number.int({ min: 10, max: 30 });
    const selectedUsers = faker.helpers.arrayElements(users, memberCount);
    for (const user of selectedUsers) {
      if (user.id === club.owner_id) continue;
      const status = club.is_private ? faker.helpers.arrayElement(['PENDING', 'APPROVED', 'APPROVED']) : 'APPROVED';
      clubMembers.push({ club_id: club.id, user_id: user.id, role: 'MEMBER', status });
      if (status === 'APPROVED') {
        chatMembers.push({ room_id: room.id, user_id: user.id, role: 'MEMBER' });
      }
    }
  }
  await knex('club_members').insert(clubMembers).onConflict(['club_id', 'user_id']).ignore();

  // 4. Activities
  console.log('Generating Activities (dynamic timeline)...');
  const activitiesToInsert = [];
  const totalActivities = 150;

  for (let i = 0; i < totalActivities; i++) {
    // 10% past, 90% future (30% <7 days, 50% 7-30 days, 10% 30-60 days)
    const random = Math.random();
    let startTime: Date;
    let status: string;
    
    if (random < 0.10) {
      startTime = generatePastDate(1, 30);
      status = faker.helpers.arrayElement(['COMPLETED', 'CANCELLED']);
    } else if (random < 0.40) {
      startTime = generateFutureDate(0, 7);
      status = 'PUBLISHED';
    } else if (random < 0.90) {
      startTime = generateFutureDate(8, 30);
      status = 'PUBLISHED';
    } else {
      startTime = generateFutureDate(31, 60);
      status = 'PUBLISHED';
    }

    const host = faker.helpers.arrayElement(users);
    const category = faker.helpers.arrayElement(['SPORTS', 'INDOOR', 'OUTDOOR', 'SOCIAL', 'PARTY', 'ENTERTAINMENT', 'TRAVEL', 'LIFESTYLE']);
    
    activitiesToInsert.push({
      host_id: host.id,
      club_id: faker.datatype.boolean() ? faker.helpers.arrayElement(clubs).id : null,
      title: faker.lorem.words(3) + ' ' + faker.string.uuid().slice(0, 4),
      description: faker.lorem.paragraph(),
      category,
      sub_category: category === 'SPORTS' ? faker.helpers.arrayElement(['FOOTBALL', 'CRICKET', 'TENNIS', 'BASKETBALL']) : null,
      venue_name: faker.company.name(),
      venue_locality: faker.location.city(),
      location_point: knex.raw('ST_SetSRID(ST_MakePoint(?, ?), 4326)', [faker.location.longitude(), faker.location.latitude()]),
      start_time: startTime,
      end_time: new Date(startTime.getTime() + faker.number.int({ min: 1, max: 4 }) * 60 * 60 * 1000),
      max_participants: faker.number.int({ min: 4, max: 20 }),
      approved_count: 0,
      status,
      min_reliability_score: faker.helpers.arrayElement([0, 3.0, 4.0, 4.5]),
      require_identity_tier: faker.helpers.arrayElement([0, 1, 2]),
      is_urgent: status === 'PUBLISHED' && startTime.getTime() - Date.now() < 24 * 60 * 60 * 1000,
    });
  }
  const activities = await knex('activities').insert(activitiesToInsert).returning('*');

  // 5. Participations, Attendance, Reviews
  console.log('Generating Participations, Attendance & Reviews...');
  const participationsToInsert = [];
  const attendanceToInsert = [];
  const reviewsToInsert = [];
  const activityChatRooms = activities.map(a => ({ type: 'ACTIVITY', reference_id: a.id }));
  const activityRooms = await knex('chat_rooms').insert(activityChatRooms).returning('*');

  for (let i = 0; i < activities.length; i++) {
    const activity = activities[i];
    const room = activityRooms[i];
    chatMembers.push({ room_id: room.id, user_id: activity.host_id, role: 'OWNER' });

    // Host identity requirement safety
    if (activity.require_identity_tier > 0) {
       await knex('users').where({ id: activity.host_id }).update({ identity_tier: 2 });
    }

    const participantsCount = faker.number.int({ min: 1, max: activity.max_participants + 5 });
    const selectedUsers = faker.helpers.arrayElements(users, participantsCount);
    let approvedCount = 0;
    
    for (const user of selectedUsers) {
      if (user.id === activity.host_id) continue;
      
      let pStatus = 'PENDING';
      if (approvedCount < activity.max_participants) {
        pStatus = faker.helpers.arrayElement(['APPROVED', 'APPROVED', 'APPROVED', 'REJECTED']);
        if (activity.status === 'COMPLETED' || activity.status === 'CANCELLED') pStatus = 'APPROVED';
      } else {
        pStatus = 'WAITLISTED';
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
          const outcome = faker.helpers.arrayElement(['HOST_CONFIRMED', 'HOST_CONFIRMED', 'HOST_CONFIRMED', 'ABSENT']);
          attendanceToInsert.push({
            activity_id: activity.id,
            user_id: user.id,
            status: outcome,
            host_verified: outcome === 'HOST_CONFIRMED',
            created_at: new Date(activity.end_time.getTime() + 60 * 60 * 1000)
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

  // Chunk inserts for bulk data
  const chunkSize = 1000;
  for (let i = 0; i < participationsToInsert.length; i += chunkSize) {
    await knex('activity_participants').insert(participationsToInsert.slice(i, i + chunkSize)).onConflict(['activity_id', 'user_id']).ignore();
  }
  for (let i = 0; i < chatMembers.length; i += chunkSize) {
    await knex('chat_members').insert(chatMembers.slice(i, i + chunkSize)).onConflict(['room_id', 'user_id']).ignore();
  }
  if (attendanceToInsert.length > 0) {
    for (let i = 0; i < attendanceToInsert.length; i += chunkSize) {
      await knex('attendance').insert(attendanceToInsert.slice(i, i + chunkSize)).onConflict(['activity_id', 'user_id']).ignore();
    }
  }
  if (reviewsToInsert.length > 0) {
    for (let i = 0; i < reviewsToInsert.length; i += chunkSize) {
      await knex('reviews').insert(reviewsToInsert.slice(i, i + chunkSize));
    }
  }

  // 6. Communications (Messages, Feeds)
  console.log('Generating Chat Messages & Feeds...');
  const chatMessagesToInsert = [];
  const feedPostsToInsert = [];
  
  const allRooms = [...chatRooms, ...activityRooms];
  for (const room of allRooms) {
    const members = chatMembers.filter(m => m.room_id === room.id);
    if (members.length === 0) continue;

    const messageCount = faker.number.int({ min: 0, max: 5 });
    for (let j = 0; j < messageCount; j++) {
      const author = faker.helpers.arrayElement(members);
      chatMessagesToInsert.push({
        room_id: room.id,
        user_id: author.user_id,
        content: faker.lorem.sentence(),
        created_at: generatePastDate(0, 3)
      });
    }
  }

  for (let i = 0; i < chatMessagesToInsert.length; i += chunkSize) {
    await knex('chat_messages').insert(chatMessagesToInsert.slice(i, i + chunkSize));
  }

  for (const club of clubs) {
    const postsCount = faker.number.int({ min: 2, max: 10 });
    for (let i = 0; i < postsCount; i++) {
      feedPostsToInsert.push({
        club_id: club.id,
        author_id: club.owner_id,
        content: faker.lorem.sentences(2),
        is_announcement: faker.datatype.boolean(),
        created_at: generatePastDate(0, 10)
      });
    }
  }
  await knex('club_feed_posts').insert(feedPostsToInsert);

  console.log('Seed Generation Complete! 🚀');
}
