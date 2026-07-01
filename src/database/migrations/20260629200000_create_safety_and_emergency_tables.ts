import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 1. Emergency Contacts
  const hasEmergencyContacts = await knex.schema.hasTable('user_emergency_contacts');
  if (!hasEmergencyContacts) {
    await knex.schema.createTable('user_emergency_contacts', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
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
      table.uuid('rater_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
      table.uuid('ratee_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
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
      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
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
      table
        .enum('type', ['SOS', 'FAKE_CHECKIN', 'LOW_SAFETY', 'REPORT'], {
          useNative: true,
          enumName: 'safety_incident_type_enum',
        })
        .notNullable();
      table
        .enum('severity', ['HIGH', 'MEDIUM', 'LOW'], {
          useNative: true,
          enumName: 'safety_incident_severity_enum',
        })
        .notNullable()
        .defaultTo('MEDIUM');
      table
        .enum('status', ['NEW', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'], {
          useNative: true,
          enumName: 'safety_incident_status_enum',
        })
        .notNullable()
        .defaultTo('NEW');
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
  await knex.raw('DROP TYPE IF EXISTS safety_incident_status_enum CASCADE');
  await knex.raw('DROP TYPE IF EXISTS safety_incident_severity_enum CASCADE');
  await knex.raw('DROP TYPE IF EXISTS safety_incident_type_enum CASCADE');
}
