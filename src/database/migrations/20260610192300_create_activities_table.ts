import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  // Enable PostGIS extension
  await knex.raw('CREATE EXTENSION IF NOT EXISTS postgis');

  await knex.schema.createTable('activities', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('host_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    
    table.string('title').notNullable();
    table.text('description').nullable();
    table.string('category').notNullable(); // INDOOR, OUTDOOR, TRAVEL
    table.string('venue_name').nullable();
    
    // PostGIS geography point (long, lat)
    table.specificType('location_point', 'geography(point, 4326)').notNullable();
    
    table.timestamp('start_time').notNullable();
    table.timestamp('end_time').notNullable();
    
    table.integer('max_participants').notNullable().defaultTo(1);
    table.integer('approved_count').notNullable().defaultTo(0);
    table.integer('waitlist_count').notNullable().defaultTo(0);
    
    table.string('status').notNullable().defaultTo('DRAFT'); // DRAFT, OPEN, FULL, ONGOING, COMPLETED, CANCELLED
    
    table.timestamps(true, true);
    table.timestamp('deleted_at').nullable();

    // Indexes
    table.index('host_id');
    table.index('status');
    table.index('start_time');
    table.index('category');
  });

  // GIST index for spatial queries
  await knex.raw('CREATE INDEX activities_location_point_gist ON activities USING GIST (location_point)');
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('activities');
}
