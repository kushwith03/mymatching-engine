import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('activity_recaps', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('activity_id')
      .notNullable()
      .references('id')
      .inTable('activities')
      .onDelete('CASCADE');
    table.uuid('host_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('image_url');
    table.text('caption').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('recap_reactions', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('recap_id')
      .notNullable()
      .references('id')
      .inTable('activity_recaps')
      .onDelete('CASCADE');
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.timestamp('created_at').defaultTo(knex.fn.now());

    table.unique(['recap_id', 'user_id']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('recap_reactions');
  await knex.schema.dropTableIfExists('activity_recaps');
}
