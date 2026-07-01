import type { Knex } from 'knex';
import { faker } from '@faker-js/faker';

export const generateFutureDate = (minDays: number, maxDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() + faker.number.int({ min: minDays, max: maxDays }));
  d.setHours(
    faker.number.int({ min: 8, max: 20 }),
    faker.helpers.arrayElement([0, 15, 30, 45]),
    0,
    0,
  );
  return d;
};

export const generatePastDate = (minDays: number, maxDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() - faker.number.int({ min: minDays, max: maxDays }));
  d.setHours(
    faker.number.int({ min: 8, max: 20 }),
    faker.helpers.arrayElement([0, 15, 30, 45]),
    0,
    0,
  );
  return d;
};

export const generateUsers = async (knex: Knex, count: number) => {
  console.log('Generating Users...');
  const usersToInsert = Array.from({ length: count }).map(() => ({
    phone_number: faker.phone.number(),
    display_name: faker.person.fullName(),
    username: faker.internet.username() + faker.string.uuid().slice(0, 5),
    profile_photo_url: faker.image.avatar(),
    city: faker.location.city(),
    identity_tier: faker.helpers.arrayElement([1, 2]),
    reliability_score: faker.number.float({ min: 3.5, max: 5.0, fractionDigits: 1 }),
    gender: faker.helpers.arrayElement(['MALE', 'FEMALE']),
    bio: faker.lorem.sentence(),
    active_intents: ['DATING', 'SPORTS'],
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
  }));
  return await knex('users').insert(usersToInsert).returning('*');
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const generateClubs = async (knex: Knex, count: number, users: any[]) => {
  console.log('Generating Clubs...');
  const clubCategories = [
    'SPORTS',
    'SOCIAL',
    'PARTY',
    'ENTERTAINMENT',
    'TRAVEL',
    'LIFESTYLE',
    'INDOOR',
    'OUTDOOR',
  ];
  const clubsToInsert = Array.from({ length: count }).map(() => {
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
  return await knex('clubs').insert(clubsToInsert).returning('*');
};
