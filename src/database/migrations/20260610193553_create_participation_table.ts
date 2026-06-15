import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('activity_participants', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('activity_id')
      .notNullable()
      .references('id')
      .inTable('activities')
      .onDelete('CASCADE');
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');

    // Status: PENDING, APPROVED, REJECTED, WAITLISTED, CANCELLED
    table.string('status').notNullable().defaultTo('PENDING');
    table.text('message').nullable(); // Optional intro message from participant

    table.timestamp('responded_at').nullable(); // When host approved/rejected
    table.timestamps(true, true);
    table.timestamp('deleted_at').nullable();

    // Indexes
    table.index(['activity_id', 'status']);
    table.index(['user_id', 'status']);
    table.unique(['activity_id', 'user_id']); // Prevent multiple participation entries per user per activity
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('activity_participants');
}
