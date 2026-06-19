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

// Explicitly restricted to 5MB ZIP files for offline Aadhaar XML verification
const uploadAadhaarZip = multer({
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

router.post('/request-otp', otpRequestLimiter, authController.requestOTP);
router.post('/verify-otp', otpVerifyLimiter, optionalAuth, authController.verifyOTP);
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
  uploadAadhaarZip.single('zipFile'),
  verificationController.verifyAadhaar,
);

export default router;
