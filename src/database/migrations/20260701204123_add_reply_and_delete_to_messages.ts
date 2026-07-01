import type { Knex } from "knex";


export async function up(knex: Knex): Promise<void> {
  const hasReplyToId = await knex.schema.hasColumn('chat_messages', 'reply_to_id');
  const hasDeletedAt = await knex.schema.hasColumn('chat_messages', 'deleted_at');

  await knex.schema.alterTable("chat_messages", (table) => {
    if (!hasReplyToId) table.uuid("reply_to_id").references("id").inTable("chat_messages").onDelete("SET NULL");
    if (!hasDeletedAt) table.timestamp("deleted_at", { useTz: true }).defaultTo(null);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable("chat_messages", (table) => {
    table.dropColumn("reply_to_id");
    table.dropColumn("deleted_at");
  });
}

