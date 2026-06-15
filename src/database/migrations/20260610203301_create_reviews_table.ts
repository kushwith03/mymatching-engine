import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('reviews', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('activity_id')
      .notNullable()
      .references('id')
      .inTable('activities')
      .onDelete('CASCADE');
    table.uuid('reviewer_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.uuid('reviewee_id').notNullable().references('id').inTable('users').onDelete('CASCADE');

    // HOST_REVIEWING_PARTICIPANT, PARTICIPANT_REVIEWING_HOST
    table.string('review_type').notNullable();

    table.integer('rating').notNullable(); // 1-5
    table.text('comment').nullable();

    table.boolean('is_visible').notNullable().defaultTo(false);

    table.timestamp('submitted_at').defaultTo(knex.fn.now());
    table.timestamp('visible_at').nullable();

    table.timestamps(true, true);
    table.timestamp('deleted_at').nullable();

    // Indexes
    table.index(['activity_id', 'reviewer_id', 'reviewee_id']);
    table.index(['reviewee_id', 'is_visible']);
    table.unique(['activity_id', 'reviewer_id', 'reviewee_id']); // One review per user per activity per target
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('reviews');
}
