import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Alter reference_id from uuid to string (varchar)
  await knex.schema.alterTable('chat_rooms', (table) => {
    table.string('reference_id', 255).alter();
  });
}

export async function down(knex: Knex): Promise<void> {
  // If we revert, any string data like userA_userB will fail to cast back to UUID.
  // We can try to cast, but we might lose data.
  await knex.raw('ALTER TABLE chat_rooms ALTER COLUMN reference_id TYPE uuid USING reference_id::uuid');
}
