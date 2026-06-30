import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  const hasVenueLat = await knex.schema.hasColumn('mystery_challenges', 'venue_lat');
  if (!hasVenueLat) {
    await knex.schema.alterTable('mystery_challenges', (table) => {
      table.double('venue_lat').nullable();
      table.double('venue_lng').nullable();
      table.string('venue_name').nullable();
      table.timestamp('scheduled_at').nullable();
      table.timestamp('sender_arrived_at').nullable();
      table.timestamp('receiver_arrived_at').nullable();
      table.boolean('sender_is_late').notNullable().defaultTo(false);
      table.boolean('receiver_is_late').notNullable().defaultTo(false);
      table.timestamp('started_at').nullable();
      table.timestamp('completed_at').nullable();
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  const hasVenueLat = await knex.schema.hasColumn('mystery_challenges', 'venue_lat');
  if (hasVenueLat) {
    await knex.schema.alterTable('mystery_challenges', (table) => {
      table.dropColumn('venue_lat');
      table.dropColumn('venue_lng');
      table.dropColumn('venue_name');
      table.dropColumn('scheduled_at');
      table.dropColumn('sender_arrived_at');
      table.dropColumn('receiver_arrived_at');
      table.dropColumn('sender_is_late');
      table.dropColumn('receiver_is_late');
      table.dropColumn('started_at');
      table.dropColumn('completed_at');
    });
  }
}
