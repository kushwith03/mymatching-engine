import type { Knex } from 'knex';

const tables = [
  'users',
  'groups',
  'activities',
  'activity_participants',
  'chat_rooms',
  'chat_messages',
  'notifications',
  'attendance',
];

export async function up(knex: Knex): Promise<void> {
  for (const table of tables) {
    await knex.schema.alterTable(table, (t) => {
      t.boolean('is_sample_data').defaultTo(false).notNullable().index();
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  for (const table of tables) {
    await knex.schema.alterTable(table, (t) => {
      t.dropColumn('is_sample_data');
    });
  }
}
