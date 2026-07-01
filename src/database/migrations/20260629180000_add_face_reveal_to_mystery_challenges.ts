import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  const hasRevealStage = await knex.schema.hasColumn('mystery_challenges', 'reveal_stage');
  if (!hasRevealStage) {
    await knex.schema.alterTable('mystery_challenges', (table) => {
      table
        .enum('reveal_stage', ['BLUR_20', 'BLUR_50', 'REVEAL_100'], {
          useNative: true,
          enumName: 'reveal_stage_enum',
        })
        .notNullable()
        .defaultTo('BLUR_20');
      table.timestamp('venue_confirmed_at').nullable();
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  const hasRevealStage = await knex.schema.hasColumn('mystery_challenges', 'reveal_stage');
  if (hasRevealStage) {
    await knex.schema.alterTable('mystery_challenges', (table) => {
      table.dropColumn('reveal_stage');
      table.dropColumn('venue_confirmed_at');
    });
    await knex.raw('DROP TYPE IF EXISTS reveal_stage_enum CASCADE');
  }
}
