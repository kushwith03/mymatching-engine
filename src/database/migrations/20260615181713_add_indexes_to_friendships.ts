import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('friendships', (table) => {
    // Index on user_id_2 alone to optimize OR queries: (user_id_1 = X OR user_id_2 = X)
    table.index('user_id_2');
    // Index on status for faster filtering
    table.index('status');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('friendships', (table) => {
    table.dropIndex('user_id_2');
    table.dropIndex('status');
  });
}

