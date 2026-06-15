import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('activities', (table) => {
    table.boolean('is_urgent').notNullable().defaultTo(false);
    table.timestamp('urgent_at').nullable();

    // Index for optimized marketplace sorting
    table.index(['is_urgent', 'start_time']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('activities', (table) => {
    table.dropIndex(['is_urgent', 'start_time']);
    table.dropColumn('urgent_at');
    table.dropColumn('is_urgent');
  });
}
