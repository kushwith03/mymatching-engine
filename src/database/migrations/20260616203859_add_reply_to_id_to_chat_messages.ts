import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('chat_messages', (table) => {
    table
      .uuid('reply_to_id')
      .nullable()
      .references('id')
      .inTable('chat_messages')
      .onDelete('SET NULL');
  });
}

export async function down(knex: Knex): Promise<void> {
  const hasColumn = await knex.schema.hasColumn('chat_messages', 'reply_to_id');
  if (hasColumn) {
    await knex.schema.alterTable('chat_messages', (table) => {
      table.dropColumn('reply_to_id');
    });
  }
}
