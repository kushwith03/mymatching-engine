import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('demand_signals', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').references('id').inTable('users').onDelete('SET NULL').nullable();
    table.string('anonymous_session_id').nullable();
    table.string('category').notNullable();
    
    // Geographical storage
    table.decimal('lat', 10, 8).notNullable();
    table.decimal('lng', 11, 8).notNullable();
    table.specificType('location', 'geometry(Point, 4326)').notNullable();
    
    table.integer('radius_km').notNullable().defaultTo(10);
    
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    // Unique constraint to prevent spam
    table.unique(['user_id', 'anonymous_session_id', 'category'], {
        indexName: 'idx_demand_signals_user_session_category'
    });
  });

  // Create spatial index
  await knex.raw(`
    CREATE INDEX idx_demand_signals_location ON demand_signals USING GIST (location);
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('demand_signals');
}
