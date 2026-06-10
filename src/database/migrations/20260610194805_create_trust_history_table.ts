import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('trust_history', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    
    // Event Types: ACCOUNT_CREATED, ACTIVITY_COMPLETED, HOSTED_ACTIVITY_COMPLETED, LATE_CANCELLATION, NO_SHOW, MANUAL_ADJUSTMENT, ATTENDANCE_CONFIRMED
    table.string('event_type').notNullable();
    
    table.decimal('points_delta', 5, 2).notNullable(); // e.g., +10.00, -5.50
    table.decimal('previous_score', 5, 2).notNullable();
    table.decimal('new_score', 5, 2).notNullable();
    
    table.string('reason').nullable();
    table.jsonb('metadata').nullable(); // For storing activity_id, actor_id, etc.
    
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    table.index(['user_id', 'created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('trust_history');
}
