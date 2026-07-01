import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  const hasColumn = await knex.schema.hasColumn("notifications", "is_seen");
  if (!hasColumn) {
    await knex.schema.alterTable("notifications", (table) => {
      table.boolean("is_seen").defaultTo(false).notNullable();
      // Also backfill existing rows
    });
    
    // Set existing notifications to seen so we don't spam users with old unread badge counts
    await knex("notifications").update({ is_seen: true });
    
    // Add index for faster unread/unseen counts
    await knex.schema.alterTable("notifications", (table) => {
      table.index(["recipient_id", "is_seen"]);
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  const hasColumn = await knex.schema.hasColumn("notifications", "is_seen");
  if (hasColumn) {
    await knex.schema.alterTable("notifications", (table) => {
      table.dropIndex(["recipient_id", "is_seen"]);
      table.dropColumn("is_seen");
    });
  }
}
