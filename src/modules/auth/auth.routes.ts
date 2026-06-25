import { Router } from 'express';
import multer from 'multer';
import * as authController from './auth.controller.js';
import * as oauthController from './oauth.controller.js';
import * as verificationController from './verification.controller.js';
import { authMiddleware, optionalAuth } from '../../middleware/auth.js';
import {
  otpRequestLimiter,
  otpVerifyLimiter,
  identityVerificationHourlyLimiter,
  identityVerificationDailyLimiter,
} from '../../middleware/rate-limit.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/zip' || file.mimetype === 'application/x-zip-compressed' || file.originalname.endsWith('.zip')) {
      cb(null, true);
    } else {
      cb(new Error('Only ZIP files are allowed'));
    }
  }
});

router.post('/register', authController.registerEmail);
router.post('/login/email', authController.loginEmail);

// Note: optionalAuth is used so we can link to an existing user if a token is present,
// or create a new user/login if no token is present.
router.post('/firebase-login', optionalAuth, authController.firebaseLogin);

router.post('/request-otp', authMiddleware, otpRequestLimiter, authController.requestOTP);
router.post('/link-phone', authMiddleware, otpVerifyLimiter, authController.linkPhone);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', authMiddleware, authController.getMe);

// OAuth Routes
router.get('/google', oauthController.initiateGoogleOAuth);
router.get('/google/callback', oauthController.googleCallback);

// Identity Verification Routes
router.post(
  '/verify-identity/aadhaar',
  authMiddleware,
  identityVerificationHourlyLimiter,
  identityVerificationDailyLimiter,
  upload.single('zipFile'),
  verificationController.verifyAadhaar,
);

export default router;
