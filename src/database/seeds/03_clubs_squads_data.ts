import type { Knex } from 'knex';
import { faker } from '@faker-js/faker';

export async function seed(knex: Knex): Promise<void> {
  // Create 50 Users
  const users = [];
  for (let i = 0; i < 50; i++) {
    users.push({
      phone_number: faker.phone.number({ style: 'international' }) + faker.string.uuid().slice(0, 5),
      display_name: faker.person.fullName(),
      username: faker.internet.username() + faker.string.uuid().slice(0, 5),
      profile_photo_url: faker.image.avatar(),
      city: faker.location.city(),
    });
  }
  const insertedUsers = await knex('users').insert(users).returning('*');
  
  // Create 10 Clubs
  const categories = ['SPORTS', 'SOCIAL', 'PARTY', 'ENTERTAINMENT', 'TRAVEL', 'LIFESTYLE', 'INDOOR', 'OUTDOOR'];
  const clubs = [];
  for (let i = 0; i < 10; i++) {
    const name = faker.company.name() + ' Club ' + faker.string.uuid().slice(0, 5);
    clubs.push({
      name,
      slug: faker.helpers.slugify(name).toLowerCase(),
      description: faker.lorem.paragraph(),
      category: faker.helpers.arrayElement(categories),
      city: faker.location.city(),
      cover_image_url: faker.image.urlLoremFlickr({ category: 'sports', width: 800, height: 400 }),
      logo_url: faker.image.avatar(),
      owner_id: faker.helpers.arrayElement(insertedUsers).id,
      is_private: faker.datatype.boolean(),
    });
  }
  const insertedClubs = await knex('clubs').insert(clubs).returning('*');

  // Club Memberships (approx 15 members per club)
  const clubMembers = [];
  const chatMembers = [];
  
  for (const club of insertedClubs) {
    // Add owner to members
    clubMembers.push({
      club_id: club.id,
      user_id: club.owner_id,
      role: 'OWNER',
      status: 'APPROVED'
    });

    // Create Chat Room
    const [room] = await knex('chat_rooms').insert({
      type: 'CLUB',
      reference_id: club.id,
    }).returning('*');

    chatMembers.push({
      room_id: room.id,
      user_id: club.owner_id,
      role: 'OWNER',
    });

    const membersCount = faker.number.int({ min: 5, max: 25 });
    const selectedUsers = faker.helpers.arrayElements(insertedUsers, membersCount);
    
    for (const user of selectedUsers) {
      if (user.id === club.owner_id) continue;
      const status = club.is_private ? faker.helpers.arrayElement(['PENDING', 'APPROVED', 'APPROVED']) : 'APPROVED';
      clubMembers.push({
        club_id: club.id,
        user_id: user.id,
        role: 'MEMBER',
        status
      });

      if (status === 'APPROVED') {
        chatMembers.push({
          room_id: room.id,
          user_id: user.id,
          role: 'MEMBER',
        });
      }
    }
  }
  
  await knex('club_members').insert(clubMembers).onConflict(['club_id', 'user_id']).ignore();
  await knex('chat_members').insert(chatMembers).onConflict(['room_id', 'user_id']).ignore();

  // 100 Activities (tied to clubs)
  const activities = [];
  for (let i = 0; i < 100; i++) {
    const club = faker.helpers.arrayElement(insertedClubs);
    
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + faker.number.int({ min: 1, max: 30 }));
    
    activities.push({
      host_id: club.owner_id,
      club_id: club.id,
      title: faker.lorem.words(3),
      description: faker.lorem.paragraph(),
      category: club.category,
      venue_name: faker.company.name(),
      venue_locality: club.city,
      location_point: knex.raw('ST_SetSRID(ST_MakePoint(?, ?), 4326)', [faker.location.longitude(), faker.location.latitude()]),
      start_time: tomorrow,
      end_time: new Date(tomorrow.getTime() + 3 * 60 * 60 * 1000),
      max_participants: faker.number.int({ min: 5, max: 50 }),
      status: 'OPEN',
      min_reliability_score: 0,
      require_identity_tier: 0,
    });
  }
  await knex('activities').insert(activities);

  // Chat Messages (random posts in feed)
  const feedPosts = [];
  for (const club of insertedClubs) {
    const postsCount = faker.number.int({ min: 5, max: 15 });
    for (let i = 0; i < postsCount; i++) {
      feedPosts.push({
        club_id: club.id,
        author_id: club.owner_id, // simple hack
        content: faker.lorem.sentences(2),
        is_announcement: faker.datatype.boolean(),
      });
    }
  }
  await knex('club_feed_posts').insert(feedPosts);
  
  console.log(`Seeded 50 Users, 10 Clubs, 100 Activities, and multiple memberships/feed posts.`);
}
