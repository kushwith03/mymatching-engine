import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Alter reference_id from uuid to string (varchar)
  await knex.schema.alterTable('chat_rooms', (table) => {
    table.string('reference_id', 255).alter();
  });
}

export async function down(knex: Knex): Promise<void> {
  // Safe down migration: clear invalid UUIDs instead of deleting rows
  await knex.raw(`
    UPDATE chat_rooms 
    SET reference_id = NULL 
    WHERE reference_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  `);
  await knex.raw('ALTER TABLE chat_rooms ALTER COLUMN reference_id TYPE uuid USING reference_id::uuid');
}
