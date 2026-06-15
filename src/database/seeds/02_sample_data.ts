import type { Knex } from 'knex';

export async function seed(knex: Knex): Promise<void> {
  // First get a user to act as host
  const users = await knex('users').select('*');
  console.log(`Found ${users.length} users in the database.`);
  const host = users[0];

  if (!host) {
    console.log('No users found. Please create a user first.');
    return;
  }

  // Deletes ALL existing sample activities (optional, but good for idempotency)
  // await knex('activities').where('title', 'like', 'Sample%').del();

  // Create start times (tomorrow, next week)
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(18, 0, 0, 0);

  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  nextWeek.setHours(10, 0, 0, 0);

  const weekend = new Date();
  weekend.setDate(weekend.getDate() + 4);
  weekend.setHours(14, 0, 0, 0);

  const sampleActivities = [
    {
      host_id: host.id,
      title: 'Sample: Indoor Board Games Night',
      description:
        'Join us for an evening of strategy and fun! We have Catan, Ticket to Ride, and more. Feel free to bring your own games too.',
      category: 'INDOOR',
      venue_name: 'The Board Game Cafe',
      venue_locality: 'Downtown',
      location_point: knex.raw('ST_SetSRID(ST_MakePoint(-122.4194, 37.7749), 4326)'), // SF coords
      start_time: tomorrow,
      end_time: new Date(tomorrow.getTime() + 3 * 60 * 60 * 1000), // 3 hours later
      max_participants: 6,
      approved_count: 1, // The host is usually counted, or just set to 0 and let host participate logic run
      status: 'OPEN',
      min_reliability_score: 0,
      require_identity_tier: 0,
    },
    {
      host_id: host.id,
      title: 'Sample: Outdoor Hiking Adventure',
      description:
        "A moderate 5-mile hike through the regional park. Bring plenty of water and good shoes. We'll stop for a picnic halfway.",
      category: 'OUTDOOR',
      venue_name: 'Regional Park Trailhead',
      venue_locality: 'North Hills',
      location_point: knex.raw('ST_SetSRID(ST_MakePoint(-122.4500, 37.8000), 4326)'),
      start_time: nextWeek,
      end_time: new Date(nextWeek.getTime() + 4 * 60 * 60 * 1000), // 4 hours
      max_participants: 12,
      approved_count: 0,
      status: 'OPEN',
      min_reliability_score: 50,
      require_identity_tier: 1,
    },
    {
      host_id: host.id,
      title: 'Sample: Casual Tennis Doubles',
      description:
        'Looking for 3 more people for casual doubles. Intermediate level preferred. I have extra balls but please bring your own racket.',
      category: 'SPORTS',
      venue_name: 'Community Center Courts',
      venue_locality: 'Westside',
      location_point: knex.raw('ST_SetSRID(ST_MakePoint(-122.4800, 37.7500), 4326)'),
      start_time: weekend,
      end_time: new Date(weekend.getTime() + 2 * 60 * 60 * 1000), // 2 hours
      max_participants: 3,
      approved_count: 0,
      status: 'OPEN',
      min_reliability_score: 80,
      require_identity_tier: 2, // Requires Gov ID
    },
  ];

  await knex('activities').insert(sampleActivities);
}
