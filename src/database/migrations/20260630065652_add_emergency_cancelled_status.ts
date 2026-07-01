import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.raw(
    "ALTER TYPE mystery_challenge_status_enum ADD VALUE IF NOT EXISTS 'EMERGENCY_CANCELLED'",
  );
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function down(knex: Knex): Promise<void> {
  // Enum values cannot be removed easily in PostgreSQL, so down is a no-op
}
