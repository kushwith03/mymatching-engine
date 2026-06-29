import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 1. Emergency Contacts
  const hasEmergencyContacts = await knex.schema.hasTable('user_emergency_contacts');
  if (!hasEmergencyContacts) {
    await knex.schema.createTable('user_emergency_contacts', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.string('name').notNullable();
      table.string('phone').notNullable();
      table.string('relationship').notNullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.index(['user_id']);
    });
  }

  // 2. Challenge Ratings (Safety & Trust verification)
  const hasChallengeRatings = await knex.schema.hasTable('challenge_ratings');
  if (!hasChallengeRatings) {
    await knex.schema.createTable('challenge_ratings', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table
        .uuid('challenge_id')
        .notNullable()
        .references('id')
        .inTable('mystery_challenges')
        .onDelete('CASCADE');
      table.uuid('rater_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.uuid('ratee_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.integer('safety_rating').notNullable(); // 1-5
      table.integer('trust_rating').notNullable(); // 1-5
      table.text('comments').nullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.unique(['challenge_id', 'rater_id']);
    });
  }

  // 3. Safety Incidents & Moderation Queue
  const hasSafetyIncidents = await knex.schema.hasTable('safety_incidents');
  if (!hasSafetyIncidents) {
    await knex.schema.createTable('safety_incidents', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table
        .uuid('target_user_id')
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('SET NULL');
      table
        .uuid('challenge_id')
        .nullable()
        .references('id')
        .inTable('mystery_challenges')
        .onDelete('SET NULL');
      table.string('type').notNullable(); // SOS, FAKE_CHECKIN, LOW_SAFETY, REPORT
      table.string('severity').notNullable().defaultTo('MEDIUM'); // HIGH, MEDIUM, LOW
      table.string('status').notNullable().defaultTo('NEW'); // NEW, UNDER_REVIEW, RESOLVED, DISMISSED
      table.text('details').nullable();
      table.timestamps(true, true);
      table.index(['status', 'severity']);
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('safety_incidents');
  await knex.schema.dropTableIfExists('challenge_ratings');
  await knex.schema.dropTableIfExists('user_emergency_contacts');
}
