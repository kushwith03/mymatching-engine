import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('notifications', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('recipient_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.uuid('actor_id').nullable().references('id').inTable('users').onDelete('SET NULL');
    table.uuid('activity_id').nullable().references('id').inTable('activities').onDelete('CASCADE');
    table.string('type', 50).notNullable();
    table.string('title', 255).notNullable();
    table.text('body').notNullable();
    table.boolean('is_read').defaultTo(false);
    table.jsonb('metadata').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('deleted_at').nullable();

    table.index(['recipient_id', 'is_read']);
    table.index(['activity_id']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('notifications');
}
