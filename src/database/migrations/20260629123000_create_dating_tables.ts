import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Ensure PostGIS extension is active
  await knex.raw('CREATE EXTENSION IF NOT EXISTS postgis');

  // 1. Dating Profiles Table
  await knex.schema.createTable('dating_profiles', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('user_id')
      .notNullable()
      .unique()
      .references('id')
      .inTable('users')
      .onDelete('RESTRICT');
    table.text('bio').nullable();
    table.enum('gender', ['MALE', 'FEMALE', 'NON_BINARY', 'OTHER'], { useNative: true, enumName: 'dating_gender_enum' }).notNullable();
    table.specificType('interested_in', 'text[]').notNullable();
    table.integer('min_age_preference').notNullable().defaultTo(18);
    table.integer('max_age_preference').notNullable().defaultTo(99);
    table.integer('max_distance_km').notNullable().defaultTo(25);
    table.boolean('is_mystery_opt_in').notNullable().defaultTo(false);
    table.decimal('min_required_rs', 5, 2).notNullable().defaultTo(4.0);
    table.timestamps(true, true);

    table.index(['is_mystery_opt_in', 'gender']);
  });

  // 2. Dating Matches Table
  await knex.schema.createTable('dating_matches', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('sender_id')
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('RESTRICT');
    table
      .uuid('receiver_id')
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('RESTRICT');
    table.enum('status', ['PENDING', 'ACCEPTED', 'REJECTED', 'COMMITTED', 'COMPLETED', 'CANCELLED'], { useNative: true, enumName: 'dating_match_status_enum' }).notNullable().defaultTo('PENDING');
    table.boolean('is_mystery').notNullable().defaultTo(false);
    table.timestamp('scheduled_at').nullable();
    table.string('venue_name').nullable();
    table.specificType('venue_location', 'geography(point, 4326)').nullable();
    table.timestamps(true, true);

    table.unique(['sender_id', 'receiver_id']);
    table.index(['receiver_id', 'status']);
    table.index('scheduled_at');
  });

  // Add constraint to prevent self-matching
  await knex.raw(
    'ALTER TABLE dating_matches ADD CONSTRAINT check_no_self_match CHECK (sender_id != receiver_id)',
  );

  // GIST index for dating match spatial queries
  await knex.raw(
    'CREATE INDEX idx_dating_matches_venue_location ON dating_matches USING GIST (venue_location)',
  );

  // 3. Mystery Challenges Table
  await knex.schema.createTable('mystery_challenges', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('match_id')
      .notNullable()
      .unique()
      .references('id')
      .inTable('dating_matches')
      .onDelete('CASCADE');
    table.string('title').notNullable();
    table.text('curator_notes').nullable();
    table.integer('total_stages').notNullable().defaultTo(3);
    table.integer('current_stage').notNullable().defaultTo(1);
    table.boolean('is_completed').notNullable().defaultTo(false);
    table.timestamps(true, true);
  });

  // 4. Challenge Stages Table
  await knex.schema.createTable('challenge_stages', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('challenge_id')
      .notNullable()
      .references('id')
      .inTable('mystery_challenges')
      .onDelete('CASCADE');
    table.integer('stage_number').notNullable();
    table.string('title').notNullable();
    table.text('hint_description').notNullable();
    table.specificType('secret_location', 'geography(point, 4326)').notNullable();
    table.timestamp('unlock_time').nullable();
    table.enum('status', ['LOCKED', 'UNLOCKED', 'COMPLETED'], { useNative: true, enumName: 'challenge_stage_status_enum' }).notNullable().defaultTo('LOCKED');
    table.timestamp('completed_at').nullable();

    table.unique(['challenge_id', 'stage_number']);
    table.index(['challenge_id', 'status']);
  });

  // GIST index for challenge stage secret locations
  await knex.raw(
    'CREATE INDEX idx_challenge_stages_secret_location ON challenge_stages USING GIST (secret_location)',
  );
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('challenge_stages');
  await knex.schema.dropTableIfExists('mystery_challenges');
  await knex.schema.dropTableIfExists('dating_matches');
  await knex.schema.dropTableIfExists('dating_profiles');
  await knex.raw('DROP TYPE IF EXISTS challenge_stage_status_enum CASCADE');
  await knex.raw('DROP TYPE IF EXISTS dating_match_status_enum CASCADE');
  await knex.raw('DROP TYPE IF EXISTS dating_gender_enum CASCADE');
}
