import type { Knex } from 'knex';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../.env') });

class CustomMigrationSource {
  directory: string;
  constructor(directory: string) {
    this.directory = directory;
  }

  async getMigrations() {
    const files = await fs.promises.readdir(this.directory);
    return files.filter((f) => f.endsWith('.js') || f.endsWith('.ts')).sort();
  }

  getMigrationName(migration: string) {
    return migration.replace('.js', '.ts');
  }

  async getMigration(migration: string) {
    const filePath = path.join(this.directory, migration);
    return await import(pathToFileURL(filePath).href);
  }
}

const getConnectionConfig = (defaultUrl: string) => {
  const url = process.env.DB_URL || defaultUrl;
  if (url.includes('sslmode=require')) {
    const isProduction = process.env.NODE_ENV === 'production';
    const rejectUnauthorized = isProduction
      ? true
      : process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false';
    return {
      connectionString: url,
      ssl: { rejectUnauthorized },
    };
  }
  return url;
};

const config: { [key: string]: Knex.Config } = {
  development: {
    client: 'postgresql',
    connection: getConnectionConfig('postgres://postgres:postgres@localhost:5432/mymatching'),
    searchPath: ['public'],
    migrations: {
      tableName: 'knex_migrations',
      migrationSource: new CustomMigrationSource(path.join(__dirname, 'migrations')),
    },
    seeds: {
      directory: path.join(__dirname, 'seeds'),
    },
  },

  production: {
    client: 'postgresql',
    connection: getConnectionConfig('postgres://postgres:postgres@localhost:5432/mymatching'),
    searchPath: ['public'],
    migrations: {
      tableName: 'knex_migrations',
      migrationSource: new CustomMigrationSource(path.join(__dirname, 'migrations')),
    },
    seeds: {
      directory: path.join(__dirname, 'seeds'),
    },
  },

  test: {
    client: 'postgresql',
    connection: getConnectionConfig('postgres://postgres:password@localhost:5432/mymatching_test'),
    searchPath: ['public'],
    migrations: {
      tableName: 'knex_migrations',
      migrationSource: new CustomMigrationSource(path.join(__dirname, 'migrations')),
    },
    seeds: {
      directory: path.join(__dirname, 'seeds'),
    },
  },
};

export default config;
