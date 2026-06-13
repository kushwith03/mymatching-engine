import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('feedback', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').references('id').inTable('users').onDelete('SET NULL').nullable();
    table.enum('category', ['BUG', 'FEATURE_REQUEST', 'SAFETY', 'ACCOUNT', 'OTHER']).notNullable();
    table.text('message').notNullable();
    table.enum('status', ['NEW', 'REVIEWED', 'RESOLVED']).notNullable().defaultTo('NEW');
    table.enum('priority', ['LOW', 'NORMAL', 'HIGH', 'CRITICAL']).notNullable().defaultTo('NORMAL');
    table.jsonb('context').notNullable();
    table.timestamps(true, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('feedback');
}
