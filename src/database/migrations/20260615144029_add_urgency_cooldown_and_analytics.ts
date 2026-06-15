import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('activities', (table) => {
    table.timestamp('last_urgent_at').nullable();
    table.integer('urgent_toggle_count').defaultTo(0);
  });

  await knex.schema.createTable('activity_urgent_analytics', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('activity_id')
      .references('id')
      .inTable('activities')
      .onDelete('CASCADE')
      .notNullable();
    table.uuid('user_id').references('id').inTable('users').onDelete('SET NULL').nullable();
    table.enum('event_type', ['VIEW', 'JOIN_REQUEST', 'JOIN_SUCCESS']).notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());

    table.index(['activity_id', 'event_type']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('activity_urgent_analytics');
  await knex.schema.alterTable('activities', (table) => {
    table.dropColumn('last_urgent_at');
    table.dropColumn('urgent_toggle_count');
  });
}
