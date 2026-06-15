import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Add identity_tier to users
  await knex.schema.alterTable('users', (table) => {
    table.integer('identity_tier').notNullable().defaultTo(0);
  });

  // Add min_identity_tier and min_reputation_tier to activities
  await knex.schema.alterTable('activities', (table) => {
    table.integer('min_identity_tier').notNullable().defaultTo(0);
    table.string('min_reputation_tier').nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('activities', (table) => {
    table.dropColumn('min_identity_tier');
    table.dropColumn('min_reputation_tier');
  });

  await knex.schema.alterTable('users', (table) => {
    table.dropColumn('identity_tier');
  });
}
