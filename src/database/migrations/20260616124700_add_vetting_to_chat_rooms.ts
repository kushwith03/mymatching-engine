import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`ALTER TABLE chat_rooms DROP CONSTRAINT chat_rooms_type_check`);
  await knex.raw(
    `ALTER TABLE chat_rooms ADD CONSTRAINT chat_rooms_type_check CHECK (type IN ('ACTIVITY', 'GROUP', 'CLUB', 'DM', 'VETTING'))`,
  );
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`DELETE FROM chat_rooms WHERE type NOT IN ('ACTIVITY', 'GROUP', 'CLUB', 'DM')`);
  await knex.raw(`ALTER TABLE chat_rooms DROP CONSTRAINT IF EXISTS chat_rooms_type_check`);
  await knex.raw(
    `ALTER TABLE chat_rooms ADD CONSTRAINT chat_rooms_type_check CHECK (type IN ('ACTIVITY', 'GROUP', 'CLUB', 'DM'))`,
  );
}
