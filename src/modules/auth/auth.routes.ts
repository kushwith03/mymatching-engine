import { Router } from 'express';
import * as authController from './auth.controller.js';
import * as oauthController from './oauth.controller.js';
import { authMiddleware, optionalAuth } from '../../middleware/auth.js';
import { rateLimit } from 'express-rate-limit';

const router = Router();

const otpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // limit each IP to 3 OTP requests per windowMs
  message: { error: 'Too many OTP requests from this IP, please try again after an hour' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/request-otp', otpLimiter, authController.requestOTP);
router.post('/verify-otp', optionalAuth, authController.verifyOTP);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', authMiddleware, authController.getMe);

// OAuth Routes
router.get('/google', oauthController.initiateGoogleOAuth);
router.get('/google/callback', oauthController.googleCallback);

export default router;
