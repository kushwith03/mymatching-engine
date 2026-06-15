import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Drop the old activity_messages table
  await knex.schema.dropTableIfExists('activity_messages');

  await knex.schema.createTable('chat_rooms', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.enum('type', ['ACTIVITY', 'GROUP', 'CLUB', 'DM']).notNullable();
    table.uuid('reference_id').nullable(); // e.g. activities.id
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());

    table.index(['type', 'reference_id']);
  });

  await knex.schema.createTable('chat_members', (table) => {
    table.uuid('room_id').notNullable().references('id').inTable('chat_rooms').onDelete('CASCADE');
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.enum('role', ['OWNER', 'MEMBER']).notNullable().defaultTo('MEMBER');
    table.timestamp('joined_at').defaultTo(knex.fn.now());

    table.primary(['room_id', 'user_id']);
  });

  await knex.schema.createTable('chat_messages', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('room_id').notNullable().references('id').inTable('chat_rooms').onDelete('CASCADE');
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('content', 500).notNullable();
    table.boolean('is_system').defaultTo(false);
    table.boolean('is_pinned').defaultTo(false);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    table.timestamp('deleted_at').nullable();

    table.index(['room_id', 'created_at']);
  });

  await knex.schema.createTable('message_read_receipts', (table) => {
    table
      .uuid('message_id')
      .notNullable()
      .references('id')
      .inTable('chat_messages')
      .onDelete('CASCADE');
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.timestamp('read_at').defaultTo(knex.fn.now());

    table.primary(['message_id', 'user_id']);
  });

  await knex.schema.createTable('message_reports', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('message_id')
      .notNullable()
      .references('id')
      .inTable('chat_messages')
      .onDelete('CASCADE');
    table.uuid('reporter_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('reason', 255).notNullable();
    table.enum('status', ['PENDING', 'REVIEWED', 'ACTIONED']).defaultTo('PENDING');
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('audit_logs', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('entity_type', 50).notNullable();
    table.uuid('entity_id').notNullable();
    table.uuid('actor_id').nullable().references('id').inTable('users').onDelete('SET NULL');
    table.string('action', 50).notNullable();
    table.jsonb('metadata').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());

    table.index(['entity_type', 'entity_id']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('audit_logs');
  await knex.schema.dropTableIfExists('message_reports');
  await knex.schema.dropTableIfExists('message_read_receipts');
  await knex.schema.dropTableIfExists('chat_messages');
  await knex.schema.dropTableIfExists('chat_members');
  await knex.schema.dropTableIfExists('chat_rooms');

  // Revert back to activity_messages
  await knex.schema.createTable('activity_messages', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('activity_id')
      .notNullable()
      .references('id')
      .inTable('activities')
      .onDelete('CASCADE');
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('content', 500).notNullable();
    table.boolean('is_pinned').defaultTo(false);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    table.timestamp('deleted_at').nullable();

    table.index(['activity_id', 'created_at']);
  });
}
