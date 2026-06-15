import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('user_verifications', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('type').notNullable(); // e.g., 'IDENTITY_GOV'
    table.string('status').notNullable(); // 'PENDING', 'VERIFIED', 'REJECTED'
    table.string('provider').notNullable(); // 'AADHAAR_OFFLINE'
    table.jsonb('metadata').nullable(); // For hashed unique anchor
    table.timestamp('verified_at').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('user_verifications');
}
