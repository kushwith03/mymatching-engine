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
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'supersecretaccess',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'supersecretrefresh',
    accessExpiry: process.env.NODE_ENV === 'production' ? (process.env.JWT_ACCESS_EXPIRY || '15m') : '30d',
    refreshExpiry: '7d',
  },
  cors: {
    origins: (
      process.env.ALLOWED_ORIGINS ||
      'http://localhost:3000,http://localhost:5173,http://localhost:5174,http://localhost:5175,app://-'
    )
      .split(',')
      .map((origin) => origin.trim()),
  },
  google: {
    clientId: (process.env.GOOGLE_CLIENT_ID || '').trim(),
    clientSecret: (process.env.GOOGLE_CLIENT_SECRET || '').trim(),
    callbackUrl: (
      process.env.GOOGLE_CALLBACK_URL || 'http://localhost:4000/v1/auth/google/callback'
    ).trim(),
  },
  frontendUrl: (process.env.FRONTEND_URL || 'http://localhost:5173').trim(),
  security: {
    locationBlurSecret: process.env.LOCATION_BLUR_SECRET || 'supersecretblur',
  },
  sentry: {
    dsn: process.env.SENTRY_DSN || '',
  },
  email: {
    brevoSmtpLogin: process.env.BREVO_SMTP_LOGIN || '',
    brevoSmtpKey: process.env.BREVO_SMTP_KEY || '',
    fromEmail: process.env.EMAIL_FROM || 'MyMatching <noreply@mymatching.app>',
  },
};

export const validateConfig = () => {
  const required = [
    { key: 'DB_URL', value: config.db.url },
    { key: 'REDIS_URL', value: config.redis.url },
    { key: 'JWT_ACCESS_SECRET', value: config.jwt.accessSecret },
    { key: 'JWT_REFRESH_SECRET', value: config.jwt.refreshSecret },
    { key: 'GOOGLE_CLIENT_ID', value: config.google.clientId },
    { key: 'GOOGLE_CLIENT_SECRET', value: config.google.clientSecret },
    { key: 'LOCATION_BLUR_SECRET', value: config.security.locationBlurSecret },
    { key: 'BREVO_SMTP_LOGIN', value: config.email.brevoSmtpLogin },
    { key: 'BREVO_SMTP_KEY', value: config.email.brevoSmtpKey },
  ];

  const missing = required.filter(
    (r) =>
      !r.value ||
      r.value === 'supersecretaccess' ||
      r.value === 'supersecretrefresh' ||
      r.value === 'supersecretblur',
  );

  if (config.nodeEnv === 'production' && missing.length > 0) {
    throw new Error(
      `CRITICAL CONFIG ERROR: Missing or insecure production environment variables: ${missing.map((m) => m.key).join(', ')}`,
    );
  }
};
