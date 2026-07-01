import type { Knex } from 'knex';
import { faker } from '@faker-js/faker';
import { generateFutureDate, generatePastDate } from './seed_helpers.js';

export const generateActivitiesAndParticipations = async (
  knex: Knex,
  totalActivities: number,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  users: any[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  clubs: any[],
) => {
  console.log('Generating Activities (dynamic timeline)...');
  const activitiesToInsert = [];

  for (let i = 0; i < totalActivities; i++) {
    const random = Math.random();
    let startTime: Date;
    let status: string;

    if (random < 0.1) {
      startTime = generatePastDate(1, 30);
      status = faker.helpers.arrayElement(['COMPLETED', 'CANCELLED']);
    } else if (random < 0.4) {
      startTime = generateFutureDate(0, 7);
      status = 'PUBLISHED';
    } else if (random < 0.9) {
      startTime = generateFutureDate(8, 30);
      status = 'PUBLISHED';
    } else {
      startTime = generateFutureDate(31, 60);
      status = 'PUBLISHED';
    }

    const require_identity_tier = faker.helpers.arrayElement([0, 1, 2]);
    // Fix P1: Pick a host that already meets the required tier
    const eligibleHosts = users.filter((u) => u.identity_tier >= require_identity_tier);
    const host = faker.helpers.arrayElement(eligibleHosts.length > 0 ? eligibleHosts : users);

    const category = faker.helpers.arrayElement([
      'SPORTS',
      'INDOOR',
      'OUTDOOR',
      'SOCIAL',
      'PARTY',
      'ENTERTAINMENT',
      'TRAVEL',
      'LIFESTYLE',
    ]);

    activitiesToInsert.push({
      host_id: host.id,
      club_id: faker.datatype.boolean() ? faker.helpers.arrayElement(clubs).id : null,
      title: faker.lorem.words(3) + ' ' + faker.string.uuid().slice(0, 4),
      description: faker.lorem.paragraph(),
      category,
      sub_category:
        category === 'SPORTS'
          ? faker.helpers.arrayElement(['FOOTBALL', 'CRICKET', 'TENNIS', 'BASKETBALL'])
          : null,
      venue_name: faker.company.name(),
      venue_locality: faker.location.city(),
      location_point: knex.raw('ST_SetSRID(ST_MakePoint(?, ?), 4326)', [
        faker.location.longitude(),
        faker.location.latitude(),
      ]),
      start_time: startTime,
      end_time: new Date(
        startTime.getTime() + faker.number.int({ min: 1, max: 4 }) * 60 * 60 * 1000,
      ),
      max_participants: faker.number.int({ min: 4, max: 20 }),
      approved_count: 0,
      status,
      min_reliability_score: faker.helpers.arrayElement([0, 3.0, 4.0, 4.5]),
      require_identity_tier, // No longer mutated later
      is_urgent: status === 'PUBLISHED' && startTime.getTime() - Date.now() < 24 * 60 * 60 * 1000,
    });
  }
  return await knex('activities').insert(activitiesToInsert).returning('*');
};
