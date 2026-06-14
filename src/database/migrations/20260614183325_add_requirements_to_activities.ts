import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('activities', (table) => {
    table.float('min_reliability_score').notNullable().defaultTo(0.0);
    table.integer('require_identity_tier').notNullable().defaultTo(0);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('activities', (table) => {
    table.dropColumn('min_reliability_score');
    table.dropColumn('require_identity_tier');
  });
}
