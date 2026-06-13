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

/**
 * Redis-backed store configuration
 */
const store = new RedisStore({
  sendCommand: (...args: string[]) => redisClient.sendCommand(args),
});

/**
 * Global API Limiter: 100 requests per minute
 * Excludes health check endpoints
 */
export const globalLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  store,
  handler: standardHandler,
  skip: (req) => req.path === '/v1/health' || req.path === '/health',
});

/**
 * OTP Request Limiter: 3 requests per hour per phone number
 */
export const otpRequestLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  store,
  handler: standardHandler,
  keyGenerator: (req) => {
    const phone = req.body.phone;
    if (phone) {
      return `otp-request:${normalizePhoneNumber(phone)}`;
    }
    return `otp-request:${req.ip}`;
  },
});

/**
 * OTP Verification Limiter: 5 attempts per 15 minutes per phone number
 */
export const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  store,
  handler: standardHandler,
  keyGenerator: (req) => {
    const phone = req.body.phone;
    if (phone) {
      return `otp-verify:${normalizePhoneNumber(phone)}`;
    }
    return `otp-verify:${req.ip}`;
  },
});

/**
 * Identity Verification Hourly Limiter: 2 attempts per hour per user
 */
export const identityVerificationHourlyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 2,
  store,
  handler: standardHandler,
  keyGenerator: (req: AuthRequest) => `identity-verify-hourly:${req.user?.id || req.ip}`,
});

/**
 * Identity Verification Daily Limiter: 5 attempts per 24 hours per user
 */
export const identityVerificationDailyLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, // 24 hours
  max: 5,
  store,
  handler: standardHandler,
  keyGenerator: (req: AuthRequest) => `identity-verify-daily:${req.user?.id || req.ip}`,
});

/**
 * Feedback Limiter: 5 submissions per hour per user
 */
export const feedbackLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  store,
  handler: standardHandler,
  keyGenerator: (req: AuthRequest) => `feedback:${req.user?.id || req.ip}`,
});

/**
 * Activity Creation Limiter: 5 creations per 24 hours per user
 */
export const activityCreationLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, // 24 hours
  max: 5,
  store,
  handler: createHandlerWithLog(SecurityEvent.ACTIVITY_CREATION_RATE_LIMIT_HIT),
  keyGenerator: (req: AuthRequest) => `activity-creation:${req.user?.id || req.ip}`,
});

/**
 * Join Request Limiter: 20 join requests per 24 hours per user
 */
export const joinRequestLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, // 24 hours
  max: 20,
  store,
  handler: createHandlerWithLog(SecurityEvent.JOIN_REQUEST_RATE_LIMIT_HIT),
  keyGenerator: (req: AuthRequest) => `join-request:${req.user?.id || req.ip}`,
});
