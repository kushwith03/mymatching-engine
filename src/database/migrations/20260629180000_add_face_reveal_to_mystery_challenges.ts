import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  const hasRevealStage = await knex.schema.hasColumn('mystery_challenges', 'reveal_stage');
  if (!hasRevealStage) {
    await knex.schema.alterTable('mystery_challenges', (table) => {
      table.string('reveal_stage').notNullable().defaultTo('BLUR_20');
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
  }
}
