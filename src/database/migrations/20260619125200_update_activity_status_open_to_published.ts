import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex('activities')
    .where({ status: 'OPEN' })
    .update({ status: 'PUBLISHED' });
}

export async function down(knex: Knex): Promise<void> {
  await knex('activities')
    .where({ status: 'PUBLISHED' })
    .update({ status: 'OPEN' });
}
