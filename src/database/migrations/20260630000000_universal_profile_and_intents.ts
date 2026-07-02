import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 1. Add universal profile columns to users table
  const hasBio = await knex.schema.hasColumn('users', 'bio');
  const hasGender = await knex.schema.hasColumn('users', 'gender');
  const hasLanguages = await knex.schema.hasColumn('users', 'languages');
  const hasActiveIntents = await knex.schema.hasColumn('users', 'active_intents');
  const hasConnectionPreferences = await knex.schema.hasColumn('users', 'connection_preferences');

  await knex.schema.alterTable('users', (table) => {
    if (!hasBio) table.text('bio').nullable();
    if (!hasGender) table.specificType('gender', 'dating_gender_enum').nullable();
    if (!hasLanguages) table.specificType('languages', 'text[]').notNullable().defaultTo('{English}');
    if (!hasActiveIntents) table.specificType('active_intents', 'text[]').notNullable().defaultTo('{}');
    if (!hasConnectionPreferences) table.jsonb('connection_preferences').notNullable().defaultTo('{}');
  });

  // 2. Add an index on active_intents for fast intent matching
  await knex.raw('CREATE INDEX IF NOT EXISTS idx_users_active_intents ON users USING GIN (active_intents)');

  // 3. Backfill data from dating_profiles into users
  await knex.raw(`
    UPDATE users u
    SET 
      bio = COALESCE(u.bio, dp.bio),
      gender = COALESCE(u.gender, dp.gender),
      active_intents = CASE 
        WHEN 'DATING' = ANY(u.active_intents) THEN u.active_intents 
        ELSE array_append(u.active_intents, 'DATING') 
      END,
      connection_preferences = jsonb_build_object(
        'interested_in', dp.interested_in,
        'min_age_preference', dp.min_age_preference,
        'max_age_preference', dp.max_age_preference,
        'max_distance_km', dp.max_distance_km,
        'min_required_rs', dp.min_required_rs,
        'is_mystery_opt_in', dp.is_mystery_opt_in,
        'community_guidelines_accepted', true,
        'age_confirmed', true
      )
    FROM dating_profiles dp
    WHERE u.id = dp.user_id;
  `);

  // 4. Drop foreign key constraints on dating_matches pointing to dating_profiles
  await knex.raw('ALTER TABLE dating_matches DROP CONSTRAINT IF EXISTS dating_matches_sender_id_foreign');
  await knex.raw('ALTER TABLE dating_matches DROP CONSTRAINT IF EXISTS dating_matches_receiver_id_foreign');

  // Re-point dating_matches foreign keys to users table
  await knex.raw('ALTER TABLE dating_matches ADD CONSTRAINT dating_matches_sender_id_foreign FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE RESTRICT');
  await knex.raw('ALTER TABLE dating_matches ADD CONSTRAINT dating_matches_receiver_id_foreign FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE RESTRICT');

  // 5. Replace physical dating_profiles table with a backward-compatible VIEW
  const hasTable = await knex.schema.hasTable('dating_profiles');
  if (hasTable) {
    await knex.raw('ALTER TABLE dating_profiles RENAME TO dating_profiles_legacy');
  }
  await knex.raw('DROP VIEW IF EXISTS dating_profiles');
  await knex.raw(`
    CREATE OR REPLACE VIEW dating_profiles AS
    SELECT 
      id,
      id as user_id,
      bio,
      gender,
      CASE 
        WHEN connection_preferences->'interested_in' IS NOT NULL AND jsonb_typeof(connection_preferences->'interested_in') = 'array' AND jsonb_array_length(connection_preferences->'interested_in') > 0
        THEN ARRAY(SELECT jsonb_array_elements_text(connection_preferences->'interested_in')) 
        WHEN gender = 'MALE' THEN ARRAY['FEMALE']::text[]
        WHEN gender = 'FEMALE' THEN ARRAY['MALE']::text[]
        ELSE ARRAY['FEMALE', 'MALE', 'NON_BINARY', 'OTHER']::text[] 
      END as interested_in,
      COALESCE((connection_preferences->>'min_age_preference')::integer, 18) as min_age_preference,
      COALESCE((connection_preferences->>'max_age_preference')::integer, 99) as max_age_preference,
      COALESCE((connection_preferences->>'max_distance_km')::integer, 25) as max_distance_km,
      COALESCE((connection_preferences->>'is_mystery_opt_in')::boolean, false) as is_mystery_opt_in,
      COALESCE((connection_preferences->>'min_required_rs')::numeric, 4.0) as min_required_rs,
      created_at,
      updated_at
    FROM users
    WHERE 'DATING' = ANY(active_intents);
  `);
}

export async function down(knex: Knex): Promise<void> {
  // Drop view
  await knex.raw('DROP VIEW IF EXISTS dating_profiles');

  // Rename dating_profiles_legacy back to dating_profiles
  const hasLegacy = await knex.schema.hasTable('dating_profiles_legacy');
  if (hasLegacy) {
    await knex.raw('ALTER TABLE dating_profiles_legacy RENAME TO dating_profiles');
  } else {
    // Recreate dating_profiles table
    await knex.schema.createTable('dating_profiles', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('user_id').notNullable().unique().references('id').inTable('users').onDelete('RESTRICT');
      table.text('bio').nullable();
      table.specificType('gender', 'dating_gender_enum').notNullable();
      table.specificType('interested_in', 'text[]').notNullable();
      table.integer('min_age_preference').notNullable().defaultTo(18);
      table.integer('max_age_preference').notNullable().defaultTo(99);
      table.integer('max_distance_km').notNullable().defaultTo(25);
      table.boolean('is_mystery_opt_in').notNullable().defaultTo(false);
      table.decimal('min_required_rs', 5, 2).notNullable().defaultTo(4.0);
      table.timestamps(true, true);
    });
  }

  // Clean up any dating_matches that might cause foreign key constraint violations
  await knex.raw('DELETE FROM dating_matches WHERE sender_id NOT IN (SELECT user_id FROM dating_profiles)');
  await knex.raw('DELETE FROM dating_matches WHERE receiver_id NOT IN (SELECT user_id FROM dating_profiles)');

  // Re-point foreign keys
  await knex.raw('ALTER TABLE dating_matches DROP CONSTRAINT IF EXISTS dating_matches_sender_id_foreign');
  await knex.raw('ALTER TABLE dating_matches DROP CONSTRAINT IF EXISTS dating_matches_receiver_id_foreign');
  await knex.raw('ALTER TABLE dating_matches ADD CONSTRAINT dating_matches_sender_id_foreign FOREIGN KEY (sender_id) REFERENCES dating_profiles(user_id) ON DELETE RESTRICT');
  await knex.raw('ALTER TABLE dating_matches ADD CONSTRAINT dating_matches_receiver_id_foreign FOREIGN KEY (receiver_id) REFERENCES dating_profiles(user_id) ON DELETE RESTRICT');

  // Drop columns from users
  await knex.raw('DROP INDEX IF EXISTS idx_users_active_intents');
  await knex.schema.alterTable('users', (table) => {
    table.dropColumn('connection_preferences');
    table.dropColumn('active_intents');
    table.dropColumn('languages');
    table.dropColumn('gender');
    table.dropColumn('bio');
  });
}
