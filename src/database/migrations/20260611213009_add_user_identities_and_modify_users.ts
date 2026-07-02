import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Alter users table
  await knex.schema.alterTable('users', (table) => {
    table.string('phone_number').nullable().alter();
    table.string('primary_email').nullable().unique();
  });

  // Create user_identities table
  await knex.schema.createTable('user_identities', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('provider').notNullable(); // e.g., 'GOOGLE', 'APPLE', 'OTP'
    table.string('provider_id').notNullable();
    table.string('provider_email').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());

    table.unique(['provider', 'provider_id']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('user_identities');

    // Delete users that have a null phone number, as they cannot exist in the old schema
    await knex.raw('DELETE FROM users WHERE phone_number IS NULL');
    
    await knex.schema.alterTable('users', (table) => {
      table.dropColumn('primary_email');
      table.string('phone_number').notNullable().alter();
  });
}
