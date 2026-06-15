import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Attendance Outcomes table
  await knex.schema.createTable('attendance_outcomes', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('activity_id')
      .notNullable()
      .references('id')
      .inTable('activities')
      .onDelete('CASCADE');
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');

    // ATTENDED, NO_SHOW, CANCELLED_EARLY, CANCELLED_LATE
    table.string('outcome').notNullable();

    table.timestamp('created_at').defaultTo(knex.fn.now());

    table.unique(['activity_id', 'user_id']);
    table.index(['user_id', 'outcome']);
  });

  // User Restrictions table (Bans/Participation blocks)
  await knex.schema.createTable('user_restrictions', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');

    table.string('type').notNullable(); // e.g., NO_SHOW_BAN
    table.string('reason').nullable();

    table.timestamp('expires_at').notNullable();
    table.boolean('is_active').notNullable().defaultTo(true);

    table.timestamps(true, true);
    table.index(['user_id', 'is_active', 'expires_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('user_restrictions');
  await knex.schema.dropTableIfExists('attendance_outcomes');
}
