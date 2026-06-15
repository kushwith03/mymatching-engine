import { Sentry } from './utils/sentry.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { config } from './config/index.js';
import v1Router from './api/v1/router.js';
import { errorHandler } from './middleware/error-handler.js';
import { csrfProtection } from './middleware/csrf.js';
import { globalLimiter } from './middleware/rate-limit.js';

const app = express();

app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: config.cors.origins,
    credentials: true,
  }),
);

// Apply global rate limiting
app.use(globalLimiter);

app.use(express.json());
app.use(cookieParser());
app.use(morgan('dev'));

// CSRF Protection (Global for mutations)
app.use(csrfProtection);

app.use('/v1', v1Router);

Sentry.setupExpressErrorHandler(app);

app.use(errorHandler);

export default app;
