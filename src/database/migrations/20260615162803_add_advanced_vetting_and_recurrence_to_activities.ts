import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable("activities", (table) => {
    table.integer("min_trust_score").nullable(); // Optional minimum trust score (e.g. 80 for 0.8)
    table.string("recurrence_pattern").nullable(); // e.g. 'WEEKLY', 'MONTHLY'
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable("activities", (table) => {
    table.dropColumn("min_trust_score");
    table.dropColumn("recurrence_pattern");
  });
}
