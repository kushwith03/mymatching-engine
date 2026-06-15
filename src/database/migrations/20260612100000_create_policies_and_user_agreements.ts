import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Policies table (Metadata)
  await knex.schema.createTable('policies', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('slug').notNullable().unique(); // e.g., 'terms_of_service'
    table.string('title').notNullable();
    table.string('version').notNullable(); // e.g., '1.0'
    table.string('file_path').notNullable(); // e.g., 'docs/legal/TERMS_OF_SERVICE.md'
    table.timestamp('published_at').notNullable().defaultTo(knex.fn.now());
    table.boolean('is_active').notNullable().defaultTo(true);
    table
      .enu('policy_scope', [
        'GLOBAL_REQUIRED',
        'GLOBAL_OPTIONAL',
        'FEATURE_REQUIRED',
        'FEATURE_OPTIONAL',
      ])
      .notNullable();

    table.timestamps(true, true);
  });

  // User Agreements table (Tracking)
  await knex.schema.createTable('user_agreements', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.uuid('policy_id').notNullable().references('id').inTable('policies').onDelete('CASCADE');
    table.string('policy_version').notNullable(); // Snapshot of the version accepted
    table.timestamp('accepted_at').notNullable().defaultTo(knex.fn.now());
    table.string('ip_address').nullable();
    table.string('user_agent').nullable();

    table.index(['user_id', 'policy_id']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('user_agreements');
  await knex.schema.dropTableIfExists('policies');
}
