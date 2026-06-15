import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // User Reports table
  await knex.schema.createTable('user_reports', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('reporter_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table
      .uuid('reported_user_id')
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('CASCADE');
    table
      .uuid('activity_id')
      .nullable()
      .references('id')
      .inTable('activities')
      .onDelete('SET NULL');

    // HARASSMENT, SPAM, SAFETY, NO_SHOW, OTHER
    table.string('category').notNullable();
    table.text('reason').notNullable();

    // NEW, REVIEWED, ACTION_TAKEN, DISMISSED
    table.string('status').notNullable().defaultTo('NEW');

    table.timestamps(true, true);

    table.index(['reported_user_id', 'status']);
  });

  // User Blocks table
  await knex.schema.createTable('user_blocks', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table
      .uuid('blocked_user_id')
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('CASCADE');

    table.timestamp('created_at').defaultTo(knex.fn.now());

    table.unique(['user_id', 'blocked_user_id']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('user_blocks');
  await knex.schema.dropTableIfExists('user_reports');
}
