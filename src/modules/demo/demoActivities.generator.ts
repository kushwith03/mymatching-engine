import { Knex } from 'knex';

export const generateDemoActivities = async (trx: Knex.Transaction, adminUserId: string, fakeUserIds: string[]) => {
  const now = new Date();
  const activities = [
    {
      host_id: adminUserId,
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
      location_point: trx.raw(`ST_SetSRID(ST_MakePoint(77.5946, 12.9716), 4326)::geography`), // Bangalore roughly
      is_sample_data: true,
    },
    {
      host_id: fakeUserIds[0],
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
      location_point: trx.raw(`ST_SetSRID(ST_MakePoint(77.6836, 13.3702), 4326)::geography`), // Nandi Hills
    },
    {
      host_id: adminUserId,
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
      location_point: trx.raw(`ST_SetSRID(ST_MakePoint(77.6256, 12.9348), 4326)::geography`), // Indiranagar
    },
  ];

  const insertedActivities = await trx('activities').insert(activities).returning('*');

  // Add participations
  await trx('activity_participants').insert([
    {
      activity_id: insertedActivities[0].id,
      user_id: fakeUserIds[0],
      status: 'APPROVED',
      is_sample_data: true,
    },
    {
      activity_id: insertedActivities[0].id,
      user_id: fakeUserIds[1],
      status: 'PENDING',
      is_sample_data: true,
    },
    {
      activity_id: insertedActivities[1].id,
      user_id: adminUserId,
      status: 'APPROVED',
      is_sample_data: true,
    },
    {
      activity_id: insertedActivities[2].id,
      user_id: fakeUserIds[2],
      status: 'APPROVED',
      is_sample_data: true,
    },
  ]);

  return insertedActivities;
};
