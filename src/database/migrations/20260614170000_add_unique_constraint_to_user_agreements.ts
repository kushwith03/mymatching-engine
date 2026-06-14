import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  // Drop the non-unique index if it exists
  await knex.schema.table('user_agreements', (table) => {
    table.dropIndex(['user_id', 'policy_id']);
    
    // Add unique constraint for (user_id, policy_id, policy_version)
    // This allows a user to agree to different versions of the same policy,
    // but prevents duplicate records for the same version.
    table.unique(['user_id', 'policy_id', 'policy_version']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.table('user_agreements', (table) => {
    table.dropUnique(['user_id', 'policy_id', 'policy_version']);
    table.index(['user_id', 'policy_id']);
  });
}
