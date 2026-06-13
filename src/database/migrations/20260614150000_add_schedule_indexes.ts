import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('activities', (table) => {
    table.index(['host_id', 'status'], 'idx_activities_host_status');
  });

  await knex.schema.alterTable('activity_participants', (table) => {
    table.index(['user_id', 'status'], 'idx_participants_user_status');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('activities', (table) => {
    table.dropIndex(['host_id', 'status'], 'idx_activities_host_status');
  });

  await knex.schema.alterTable('activity_participants', (table) => {
    table.dropIndex(['user_id', 'status'], 'idx_participants_user_status');
  });
}
