import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../.env') });

export const config = {
  port: process.env.PORT || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  db: {
    url: process.env.DB_URL || 'postgres://postgres:postgres@localhost:5432/mymatching',
  },
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
};
