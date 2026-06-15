import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('friendships', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id_1').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.uuid('user_id_2').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('status').notNullable().defaultTo('PENDING'); // PENDING, ACCEPTED, BLOCKED
    table
      .uuid('action_user_id')
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('CASCADE');

    table.timestamp('created_at').defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at').defaultTo(knex.fn.now()).notNullable();

    // Enforce uniqueness for the pair
    table.unique(['user_id_1', 'user_id_2']);
  });

  // Enforce ordering to avoid bidirectional duplicate records
  await knex.raw(`
    ALTER TABLE friendships
    ADD CONSTRAINT check_user_order CHECK (user_id_1 < user_id_2);
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('friendships');
}
