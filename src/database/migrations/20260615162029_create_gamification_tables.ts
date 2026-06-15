import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("gamification_profiles", (table) => {
    table.uuid("user_id").primary().references("id").inTable("users").onDelete("CASCADE");
    table.integer("level").notNullable().defaultTo(1);
    table.integer("xp").notNullable().defaultTo(0);
    table.integer("current_streak").notNullable().defaultTo(0);
    table.integer("longest_streak").notNullable().defaultTo(0);
    table.timestamp("last_activity_date").nullable();
    table.boolean("is_elite").notNullable().defaultTo(false);
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.timestamp("updated_at").defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("user_badges", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.uuid("user_id").notNullable().references("id").inTable("users").onDelete("CASCADE");
    table.string("badge_type").notNullable(); // e.g. 'SUPER_HOST', 'EARLY_BIRD'
    table.string("name").notNullable();
    table.string("description").nullable();
    table.timestamp("earned_at").defaultTo(knex.fn.now());
    
    table.unique(["user_id", "badge_type"]);
  });

  // Create initial profiles for existing users
  await knex.raw(`
    INSERT INTO gamification_profiles (user_id)
    SELECT id FROM users
    ON CONFLICT (user_id) DO NOTHING;
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("user_badges");
  await knex.schema.dropTableIfExists("gamification_profiles");
}
