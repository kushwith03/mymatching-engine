import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('chat_rooms', (table) => {
    // Add status ENUM with a default of ACTIVE
    table.string('status').notNullable().defaultTo('ACTIVE');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('chat_rooms', (table) => {
    table.dropColumn('status');
  });
}
