import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  // Create groups table
  await knex.schema.createTable('groups', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('name', 100).notNullable();
    table.text('description').nullable();
    table.string('avatar_url', 255).nullable();
    table.uuid('owner_id').nullable().references('id').inTable('users').onDelete('SET NULL');
    table.boolean('is_private').notNullable().defaultTo(false);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    table.timestamp('deleted_at').nullable();
  });

  // Create group_memberships table
  await knex.schema.createTable('group_memberships', (table) => {
    table.uuid('group_id').notNullable().references('id').inTable('groups').onDelete('CASCADE');
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.enum('role', ['OWNER', 'ADMIN', 'MEMBER']).notNullable().defaultTo('MEMBER');
    table.timestamp('joined_at').defaultTo(knex.fn.now());

    table.primary(['group_id', 'user_id']);
  });

  // Add group_id to activities table
  await knex.schema.alterTable('activities', (table) => {
    table.uuid('group_id').nullable().references('id').inTable('groups').onDelete('SET NULL');
    table.index(['group_id']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('activities', (table) => {
    table.dropIndex(['group_id']);
    table.dropColumn('group_id');
  });

  await knex.schema.dropTableIfExists('group_memberships');
  await knex.schema.dropTableIfExists('groups');
}
