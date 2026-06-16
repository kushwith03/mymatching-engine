import type { Knex } from 'knex';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../../.env') });

const config: { [key: string]: Knex.Config } = {
  development: {
    client: 'postgresql',
    connection: process.env.DB_URL || 'postgres://postgres:postgres@localhost:5432/mymatching',
    migrations: {
      tableName: 'knex_migrations',
      directory: './migrations',
    },
  },

  production: {
    client: 'postgresql',
    connection: process.env.DB_URL,
    migrations: {
      tableName: 'knex_migrations',
      directory: './migrations',
    },
  },

  test: {
    client: 'postgresql',
    connection: process.env.DB_URL || 'postgres://postgres:password@localhost:5432/mymatching_test',
    migrations: {
      tableName: 'knex_migrations',
      directory: './migrations',
    },
  },
};

export default config;
