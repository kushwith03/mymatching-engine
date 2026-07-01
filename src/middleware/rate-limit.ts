import { rateLimit } from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { redisClient } from '../database/redis.js';
import { StatusCodes } from 'http-status-codes';
import { Request, Response } from 'express';
import { AuthRequest } from './auth.js';
import { normalizePhoneNumber } from '../utils/phone.js';
import { logSecurityEvent, SecurityEvent } from '../utils/security.logger.js';

/**
 * Standardized rate limit error handler
 */
const standardHandler = (req: Request, res: Response) => {
  res.status(StatusCodes.TOO_MANY_REQUESTS).json({
    success: false,
    code: 'TOO_MANY_REQUESTS',
    error: 'Too many requests, please try again later.',
  });
};

const createHandlerWithLog = (event: SecurityEvent) => {
  return (req: Request, res: Response) => {
    const authReq = req as AuthRequest;
    logSecurityEvent({
      event,
      userId: authReq.user?.id,
      ip: req.ip,
      reason: 'Rate limit exceeded',
    });
    standardHandler(req, res);
  };
};

const createStore = (prefix: string) => {
  if (process.env.NODE_ENV === 'test') {
    return undefined;
  }
  return new RedisStore({
    // @ts-expect-error - Deliberate fail-open if Redis is not ready
    sendCommand: async (...args: string[]) => {
      if (!redisClient.isOpen) {
        return null;
      }
      try {
        return await redisClient.sendCommand(args);
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (err) {
        // Log error and fail-open gracefully
        return null;
      }
    },
    prefix: `rl:${prefix}:`,
  });
};

/**
 * Global API Limiter: 100 requests per minute
 * Excludes health check endpoints
 */
export const globalLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  store: createStore('global'),
  handler: standardHandler,
  validate: false,
  skip: (req) => req.path === '/v1/health' || req.path === '/health',
});

/**
 * OTP Request Limiter: 3 requests per hour per phone number
 */
export const otpRequestLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  store: createStore('otp-req'),
  handler: standardHandler,
  validate: false,
  keyGenerator: (req) => {
    const phone = req.body.phone;
    if (phone) {
      return normalizePhoneNumber(phone);
    }
    return req.ip || 'unknown';
  },
});

/**
 * OTP Verification Limiter: 5 attempts per 15 minutes per phone number
 */
export const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  store: createStore('otp-ver'),
  handler: standardHandler,
  validate: false,
  keyGenerator: (req) => {
    const phone = req.body.phone;
    if (phone) {
      return normalizePhoneNumber(phone);
    }
    return req.ip || 'unknown';
  },
});

/**
 * Identity Verification Hourly Limiter: 2 attempts per hour per user
 */
export const identityVerificationHourlyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 2,
  store: createStore('id-hr'),
  handler: standardHandler,
  validate: false,
  keyGenerator: (req: AuthRequest) => req.user?.id || req.ip || 'unknown',
});

/**
 * Identity Verification Daily Limiter: 5 attempts per 24 hours per user
 */
export const identityVerificationDailyLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, // 24 hours
  max: 5,
  store: createStore('id-day'),
  handler: standardHandler,
  validate: false,
  keyGenerator: (req: AuthRequest) => req.user?.id || req.ip || 'unknown',
});

/**
 * Feedback Limiter: 5 submissions per hour per user
 */
export const feedbackLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  store: createStore('feedback'),
  handler: standardHandler,
  validate: false,
  keyGenerator: (req: AuthRequest) => req.user?.id || req.ip || 'unknown',
});

/**
 * Activity Creation Limiter: 5 creations per 24 hours per user
 */
export const activityCreationLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, // 24 hours
  max: 5,
  store: createStore('act-crt-v2'), // v2 to bypass the current lockout
  handler: createHandlerWithLog(SecurityEvent.ACTIVITY_CREATION_RATE_LIMIT_HIT),
  validate: false,
  skipFailedRequests: true, // Don't count validation errors towards quota
  keyGenerator: (req: AuthRequest) => req.user?.id || req.ip || 'unknown',
});

/**
 * Join Request Limiter: 20 join requests per 24 hours per user
 */
export const joinRequestLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, // 24 hours
  max: 20,
  store: createStore('join'),
  handler: createHandlerWithLog(SecurityEvent.JOIN_REQUEST_RATE_LIMIT_HIT),
  validate: false,
  keyGenerator: (req: AuthRequest) => req.user?.id || req.ip || 'unknown',
});

/**
 * PIN Check-In Limiter: 5 attempts per 15 minutes per user
 */
export const pinCheckInLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  store: createStore('pin-chk'),
  handler: createHandlerWithLog(SecurityEvent.PIN_CHECK_IN_RATE_LIMIT_HIT),
  validate: false,
  keyGenerator: (req: AuthRequest) => req.user?.id || req.ip || 'unknown',
});
