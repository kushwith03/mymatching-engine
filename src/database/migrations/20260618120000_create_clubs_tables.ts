import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Create clubs table
  await knex.schema.createTable('clubs', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('name', 100).notNullable().unique();
    table.string('slug', 100).notNullable().unique();
    table.text('description').notNullable();
    table
      .enum(
        'category',
        ['SPORTS', 'SOCIAL', 'PARTY', 'ENTERTAINMENT', 'TRAVEL', 'LIFESTYLE', 'INDOOR', 'OUTDOOR'],
        { useNative: true, enumName: 'activity_category_enum' },
      )
      .notNullable();
    table.string('city', 100).notNullable().index();
    table.string('cover_image_url', 255).nullable();
    table.string('logo_url', 255).nullable();
    table.uuid('owner_id').nullable().references('id').inTable('users').onDelete('SET NULL');
    table.boolean('is_private').notNullable().defaultTo(false);
    table.boolean('is_verified').notNullable().defaultTo(false);
    table.text('rules').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    table.timestamp('deleted_at').nullable();

    table.index(['slug']);
    table.index(['category', 'city']);
  });

  // Create club_members table
  await knex.schema.createTable('club_members', (table) => {
    table.uuid('club_id').notNullable().references('id').inTable('clubs').onDelete('CASCADE');
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.enum('role', ['OWNER', 'ADMIN', 'MEMBER']).notNullable().defaultTo('MEMBER');
    table
      .enum('status', ['PENDING', 'APPROVED', 'REJECTED', 'BANNED'])
      .notNullable()
      .defaultTo('APPROVED');
    table.timestamp('joined_at').defaultTo(knex.fn.now());

    table.primary(['club_id', 'user_id']);
  });

  // Create club_feed_posts table
  await knex.schema.createTable('club_feed_posts', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('club_id').notNullable().references('id').inTable('clubs').onDelete('CASCADE');
    table.uuid('author_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.text('content').notNullable();
    table.string('image_url', 255).nullable();
    table.boolean('is_announcement').notNullable().defaultTo(false);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    table.timestamp('deleted_at').nullable();

    table.index(['club_id', 'created_at']);
  });

  // Add club_id to activities table
  await knex.schema.alterTable('activities', (table) => {
    table.uuid('club_id').nullable().references('id').inTable('clubs').onDelete('SET NULL');
    table.index(['club_id']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('activities', (table) => {
    table.dropIndex(['club_id']);
    table.dropColumn('club_id');
  });

  await knex.schema.dropTableIfExists('club_feed_posts');
  await knex.schema.dropTableIfExists('club_members');
  await knex.schema.dropTableIfExists('clubs');
}
