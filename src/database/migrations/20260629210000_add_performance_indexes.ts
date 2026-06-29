import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.raw('CREATE INDEX IF NOT EXISTS idx_dating_profiles_gender ON dating_profiles (gender)');
  await knex.raw('CREATE INDEX IF NOT EXISTS idx_dating_matches_sender_status ON dating_matches (sender_id, status)');
  await knex.raw('CREATE INDEX IF NOT EXISTS idx_safety_incidents_status_created ON safety_incidents (status, created_at)');
  await knex.raw('CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked_user_id ON user_blocks (blocked_user_id)');
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw('DROP INDEX IF EXISTS idx_dating_profiles_gender');
  await knex.raw('DROP INDEX IF EXISTS idx_dating_matches_sender_status');
  await knex.raw('DROP INDEX IF EXISTS idx_safety_incidents_status_created');
  await knex.raw('DROP INDEX IF EXISTS idx_user_blocks_blocked_user_id');
}
