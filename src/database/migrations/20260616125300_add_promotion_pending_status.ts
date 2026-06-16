import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.raw(
    `ALTER TABLE activity_participants DROP CONSTRAINT IF EXISTS activity_participants_status_check`,
  );
  await knex.raw(
    `ALTER TABLE activity_participants ADD CONSTRAINT activity_participants_status_check CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'WAITLISTED', 'CANCELLED', 'EXPIRED', 'PROMOTION_PENDING'))`,
  );
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(
    `ALTER TABLE activity_participants DROP CONSTRAINT IF EXISTS activity_participants_status_check`,
  );
  await knex.raw(
    `ALTER TABLE activity_participants ADD CONSTRAINT activity_participants_status_check CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'WAITLISTED', 'CANCELLED', 'EXPIRED'))`,
  );
}
