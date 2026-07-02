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
const zipUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === 'application/zip' ||
      file.mimetype === 'application/x-zip-compressed' ||
      file.originalname.endsWith('.zip')
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only ZIP files are allowed'));
    }
  },
});

router.post('/register', authController.registerEmail);
router.post('/login/email', authController.loginEmail);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);

// Note: Firebase Phone Auth is exclusively for Tier 1 Verification (linking), not initial login.
router.post('/firebase-login', authMiddleware, authController.firebaseLogin);

router.post('/request-otp', authMiddleware, otpRequestLimiter, authController.requestOTP);
router.post('/link-phone', authMiddleware, otpVerifyLimiter, authController.linkPhone);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', authMiddleware, authController.getMe);

// OAuth Routes
router.get('/google', oauthController.initiateGoogleOAuth);
router.get('/google/callback', oauthController.googleCallback);
router.post('/desktop/exchange', oauthController.exchangeDesktopToken);

// Identity Verification Routes
router.post(
  '/verify-identity/aadhaar',
  authMiddleware,
  identityVerificationHourlyLimiter,
  identityVerificationDailyLimiter,
  zipUpload.single('zipFile'),
  verificationController.verifyAadhaar,
);

router.post(
  '/verify-identity/selfie',
  authMiddleware,
  identityVerificationHourlyLimiter,
  verificationController.verifySelfie,
);

export default router;
