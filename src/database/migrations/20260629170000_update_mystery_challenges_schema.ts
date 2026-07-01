import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  const hasCategory = await knex.schema.hasColumn('mystery_challenges', 'category');
  if (!hasCategory) {
    await knex.schema.alterTable('mystery_challenges', (table) => {
      table
        .enum(
          'category',
          [
            'COFFEE',
            'LUNCH',
            'DINNER',
            'MOVIE',
            'WALK',
            'STUDY',
            'GAMING',
            'MUSEUM',
            'CAFE_WORK',
            'RANDOM',
          ],
          { useNative: true, enumName: 'mystery_challenge_category_enum' },
        )
        .notNullable()
        .defaultTo('RANDOM');
      table.boolean('sender_accepted').notNullable().defaultTo(true);
      table.boolean('receiver_accepted').notNullable().defaultTo(false);
      table
        .enum(
          'status',
          [
            'INVITATION_PENDING',
            'ACTIVE',
            'IN_PROGRESS',
            'DECLINED',
            'EXPIRED',
            'CANCELLED',
            'COMPLETED',
          ],
          { useNative: true, enumName: 'mystery_challenge_status_enum' },
        )
        .notNullable()
        .defaultTo('INVITATION_PENDING');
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
    await knex.raw('DROP TYPE IF EXISTS mystery_challenge_status_enum CASCADE');
    await knex.raw('DROP TYPE IF EXISTS mystery_challenge_category_enum CASCADE');
  }
}
