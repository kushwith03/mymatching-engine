import type { Knex } from 'knex';

const NORMALIZED_DEFAULT_RS = 4.0;
const LEGACY_UNINITIALIZED_RS = 101.0;
const LEGACY_THRESHOLD_RS = 100;

export async function up(knex: Knex): Promise<void> {
  // Alter column default to normalized 0-5 scale
  await knex.schema.alterTable('dating_profiles', (table) => {
    table.decimal('min_required_rs', 5, 2).notNullable().defaultTo(NORMALIZED_DEFAULT_RS).alter();
  });

  // Update legacy rows that were set to uninitialized/legacy 0-100 scale values
  await knex('dating_profiles').where('min_required_rs', '>=', LEGACY_THRESHOLD_RS).update({
    min_required_rs: NORMALIZED_DEFAULT_RS,
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('dating_profiles', (table) => {
    table.decimal('min_required_rs', 5, 2).notNullable().defaultTo(LEGACY_UNINITIALIZED_RS).alter();
  });
}
