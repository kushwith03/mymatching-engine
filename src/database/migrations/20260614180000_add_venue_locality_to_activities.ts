import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.table('activities', (table) => {
    table.string('venue_locality').nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.table('activities', (table) => {
    table.dropColumn('venue_locality');
  });
}
