import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  // Users table
  await knex.schema.createTable('users', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('phone_number').notNullable().unique();
    table.string('display_name').nullable();
    table.string('profile_photo_url').nullable();
    table.string('city').nullable();
    
    // Trust-related placeholders
    table.decimal('reliability_score', 3, 2).nullable(); // e.g. 4.85
    table.integer('completed_activities_count').notNullable().defaultTo(0);
    table.decimal('host_rating', 3, 2).nullable();
    table.decimal('participant_rating', 3, 2).nullable();
    table.integer('no_show_count').notNullable().defaultTo(0);
    table.integer('late_cancel_count').notNullable().defaultTo(0);

    table.timestamps(true, true);
    table.timestamp('deleted_at').nullable();
  });

  // OTP Codes table
  await knex.schema.createTable('otp_codes', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('phone_number').notNullable();
    table.string('code').notNullable();
    table.timestamp('expires_at').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    table.index(['phone_number', 'code']);
  });

  // Refresh Tokens table
  await knex.schema.createTable('refresh_tokens', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('token').notNullable().unique();
    table.timestamp('expires_at').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    table.index(['token']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('refresh_tokens');
  await knex.schema.dropTableIfExists('otp_codes');
  await knex.schema.dropTableIfExists('users');
}
