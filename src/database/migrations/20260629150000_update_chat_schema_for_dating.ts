import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 1. Update chat_rooms check constraint to include 'DATING'
  await knex.raw('ALTER TABLE chat_rooms DROP CONSTRAINT IF EXISTS chat_rooms_type_check');
  await knex.raw(
    `ALTER TABLE chat_rooms ADD CONSTRAINT chat_rooms_type_check CHECK (type IN ('ACTIVITY', 'GROUP', 'CLUB', 'DM', 'VETTING', 'DATING'))`,
  );

  // 2. Add message_type and attachment_url to chat_messages
  const hasMessageType = await knex.schema.hasColumn('chat_messages', 'message_type');
  if (!hasMessageType) {
    await knex.schema.alterTable('chat_messages', (table) => {
      table.string('message_type', 50).notNullable().defaultTo('text');
      table.text('attachment_url').nullable();
    });
  }

  // 3. Enhance message_read_receipts to support delivery and seen states
  await knex.raw('ALTER TABLE message_read_receipts ALTER COLUMN read_at DROP NOT NULL');
  await knex.raw('ALTER TABLE message_read_receipts ALTER COLUMN read_at SET DEFAULT NULL');

  const hasStatus = await knex.schema.hasColumn('message_read_receipts', 'status');
  if (!hasStatus) {
    await knex.schema.alterTable('message_read_receipts', (table) => {
      table.enum('status', ['DELIVERED', 'READ', 'FAILED'], { useNative: true, enumName: 'message_read_receipt_status_enum' }).notNullable().defaultTo('DELIVERED');
      table.timestamp('delivered_at').defaultTo(knex.fn.now());
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('message_read_receipts', (table) => {
    table.dropColumn('delivered_at');
    table.dropColumn('status');
  });

  await knex.raw('ALTER TABLE message_read_receipts ALTER COLUMN read_at SET NOT NULL');
  await knex.raw(
    'ALTER TABLE message_read_receipts ALTER COLUMN read_at SET DEFAULT CURRENT_TIMESTAMP',
  );

  await knex.schema.alterTable('chat_messages', (table) => {
    table.dropColumn('attachment_url');
    table.dropColumn('message_type');
  });

  await knex.raw('DELETE FROM chat_rooms WHERE type NOT IN (\'ACTIVITY\', \'GROUP\', \'CLUB\', \'DM\', \'VETTING\')');
  await knex.raw('ALTER TABLE chat_rooms DROP CONSTRAINT IF EXISTS chat_rooms_type_check');
  await knex.raw(
    `ALTER TABLE chat_rooms ADD CONSTRAINT chat_rooms_type_check CHECK (type IN ('ACTIVITY', 'GROUP', 'CLUB', 'DM', 'VETTING'))`,
  );
  await knex.raw('DROP TYPE IF EXISTS message_read_receipt_status_enum CASCADE');
}
