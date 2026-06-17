import { Client } from 'pg';
import fs from 'fs';
import path from 'path';

async function fixMigrations() {
  const client = new Client({
    connectionString: 'postgresql://neondb_owner:npg_X8gtD3BvUCAW@ep-odd-bird-aoxzmda2-pooler.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require'
  });
  
  await client.connect();

  const migrationsDir = path.join(process.cwd(), 'src/database/migrations');
  const files = await fs.promises.readdir(migrationsDir);
  const migrations = files.filter(f => f.endsWith('.ts')).sort();

  console.log(`Found ${migrations.length} migrations. Inserting...`);

  // We should also make sure the table exists, just in case
  await client.query(`
    CREATE TABLE IF NOT EXISTS knex_migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255),
      batch INTEGER,
      migration_time TIMESTAMPTZ
    );
  `);

  let batch = 1;
  // Get max batch if there are any existing ones
  const batchRes = await client.query('SELECT MAX(batch) as max_batch FROM knex_migrations');
  if (batchRes.rows[0].max_batch) {
    batch = batchRes.rows[0].max_batch + 1;
  }

  for (const migration of migrations) {
    // Check if it already exists
    const exists = await client.query('SELECT * FROM knex_migrations WHERE name = $1', [migration]);
    if (exists.rows.length === 0) {
      await client.query(
        'INSERT INTO knex_migrations (name, batch, migration_time) VALUES ($1, $2, NOW())',
        [migration, batch]
      );
      console.log(`Inserted: ${migration}`);
    } else {
      console.log(`Already exists: ${migration}`);
    }
  }

  console.log('Done!');
  await client.end();
}

fixMigrations().catch(console.error);
