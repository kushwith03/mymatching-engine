import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  const enumExists = await knex.raw("SELECT 1 FROM pg_type WHERE typname = 'mystery_challenge_status_enum'");
  if (enumExists.rows && enumExists.rows.length > 0) {
    await knex.raw("ALTER TYPE mystery_challenge_status_enum ADD VALUE IF NOT EXISTS 'EMERGENCY_CANCELLED'");
  }
}

export async function down(knex: Knex): Promise<void> {
  // Enum values cannot be removed easily in PostgreSQL, so down is a no-op
}

