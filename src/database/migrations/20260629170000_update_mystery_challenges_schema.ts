import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  const hasCategory = await knex.schema.hasColumn('mystery_challenges', 'category');
  if (!hasCategory) {
    await knex.schema.alterTable('mystery_challenges', (table) => {
      table.string('category').notNullable().defaultTo('RANDOM');
      table.boolean('sender_accepted').notNullable().defaultTo(true);
      table.boolean('receiver_accepted').notNullable().defaultTo(false);
      table.string('status').notNullable().defaultTo('INVITATION_PENDING');
      table.timestamp('expires_at').nullable();

      table.index(['status']);
      table.index(['expires_at']);
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  const hasCategory = await knex.schema.hasColumn('mystery_challenges', 'category');
  if (hasCategory) {
    await knex.schema.alterTable('mystery_challenges', (table) => {
      table.dropColumn('category');
      table.dropColumn('sender_accepted');
      table.dropColumn('receiver_accepted');
      table.dropColumn('status');
      table.dropColumn('expires_at');
    });
  }
}
