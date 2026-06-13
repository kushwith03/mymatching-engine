import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import logger from '../utils/logger.js';
import { config } from '../config/index.js';

export const errorHandler = (
  err: Error & { statusCode?: number },
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  logger.error(err);

  const statusCode = err.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
  
  // Sanitize message in production to prevent leaking internals
  let message = err.message || 'Internal Server Error';
  if (config.nodeEnv === 'production' && statusCode >= 500) {
    message = 'An unexpected error occurred. Please try again later.';
  }

  res.status(statusCode).json({
    error: message,
    status: statusCode,
    // Only send stack trace in development
    ...(config.nodeEnv !== 'production' && { stack: err.stack }),
  });
};
