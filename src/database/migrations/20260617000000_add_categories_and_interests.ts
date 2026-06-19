import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 1. Add sub_category to activities
  await knex.schema.alterTable('activities', (table) => {
    table.string('sub_category').nullable();
  });

  // 2. Map existing data
  await knex('activities').where('category', 'INDOOR').update({ category: 'SPORTS' });
  await knex('activities').where('category', 'OUTDOOR').update({ category: 'SPORTS' });

  // 3. Add interests to users
  await knex.schema.alterTable('users', (table) => {
    table.jsonb('interests').nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex('activities').where('category', 'SPORTS').update({ category: 'INDOOR' });

  await knex.schema.alterTable('activities', (table) => {
    table.dropColumn('sub_category');
  });

  await knex.schema.alterTable('users', (table) => {
    table.dropColumn('interests');
  });
}
