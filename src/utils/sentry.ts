import * as Sentry from '@sentry/node';
import { nodeProfilingIntegration } from '@sentry/profiling-node';
import { config } from '../config/index.js';

if (config.sentry.dsn) {
  Sentry.init({
    dsn: config.sentry.dsn,
    integrations: [
      nodeProfilingIntegration(),
    ],
    tracesSampleRate: config.nodeEnv === 'production' ? 0.2 : 1.0,
    profilesSampleRate: config.nodeEnv === 'production' ? 0.2 : 1.0,
    environment: config.nodeEnv,
  });
}

export { Sentry };
