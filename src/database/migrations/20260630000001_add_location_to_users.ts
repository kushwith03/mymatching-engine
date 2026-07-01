import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  const hasLastKnownLocation = await knex.schema.hasColumn('users', 'last_known_location');

  if (!hasLastKnownLocation) {
    await knex.schema.alterTable('users', (table) => {
      table.specificType('last_known_location', 'geography(point, 4326)').nullable();
    });

    await knex.raw(
      'CREATE INDEX IF NOT EXISTS idx_users_last_known_location ON users USING GIST (last_known_location)',
    );
  }
}

export async function down(knex: Knex): Promise<void> {
  const hasLastKnownLocation = await knex.schema.hasColumn('users', 'last_known_location');

  if (hasLastKnownLocation) {
    await knex.raw('DROP INDEX IF EXISTS idx_users_last_known_location');
    await knex.schema.alterTable('users', (table) => {
      table.dropColumn('last_known_location');
    });
  }
}
