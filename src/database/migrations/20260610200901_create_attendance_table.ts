import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('attendance', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('activity_id')
      .notNullable()
      .references('id')
      .inTable('activities')
      .onDelete('CASCADE');
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');

    // PENDING, CHECKED_IN, HOST_CONFIRMED, ABSENT
    table.string('status').notNullable().defaultTo('PENDING');

    // GPS, HOST_OVERRIDE
    table.string('check_in_method').nullable();

    // GPS Data
    table.decimal('latitude', 10, 8).nullable();
    table.decimal('longitude', 11, 8).nullable();
    table.decimal('distance_from_venue', 10, 2).nullable(); // in meters

    table.boolean('host_verified').notNullable().defaultTo(false);
    table.string('host_override_reason').nullable();

    table.timestamp('verified_at').nullable();
    table.timestamps(true, true);
    table.timestamp('deleted_at').nullable();

    // Indexes & Constraints
    table.index(['activity_id', 'status']);
    table.index(['user_id', 'status']);
    table.unique(['activity_id', 'user_id']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('attendance');
}
