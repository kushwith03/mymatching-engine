import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Keep reference_id as UUID, add reference_string for non-UUID references like DMs
  await knex.schema.alterTable('chat_rooms', (table) => {
    table.string('reference_string', 255).nullable();
    table.index(['type', 'reference_string']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('chat_rooms', (table) => {
    table.dropIndex(['type', 'reference_string']);
    table.dropColumn('reference_string');
  });
}
