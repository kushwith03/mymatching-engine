import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Alter column default
  await knex.schema.alterTable('dating_profiles', (table) => {
    table.decimal('min_required_rs', 5, 2).notNullable().defaultTo(4.0).alter();
  });

  // Update legacy rows that were set to >= 100
  await knex('dating_profiles').where('min_required_rs', '>=', 100).update({
    min_required_rs: 4.0,
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('dating_profiles', (table) => {
    table.decimal('min_required_rs', 5, 2).notNullable().defaultTo(101.0).alter();
  });
}
