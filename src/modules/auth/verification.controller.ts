import { Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { AuthRequest } from '../../middleware/auth.js';
import * as verificationService from './verification.service.js';
import logger from '../../utils/logger.js';
import { logSecurityEvent, SecurityEvent } from '../../utils/security.logger.js';

export const verifyAadhaar = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    logSecurityEvent({
      event: SecurityEvent.IDENTITY_VERIFICATION_ATTEMPT,
      userId,
      ip: req.ip,
      provider: 'AADHAAR',
    });

    if (!req.file) {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: 'Aadhaar ZIP file is required.' });
    }

    const shareCode = req.body.shareCode;
    if (!shareCode || typeof shareCode !== 'string' || shareCode.length !== 4) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ error: 'Valid 4-digit share code is required.' });
    }

    const zipBuffer = req.file.buffer;

    // Process entirely in memory
    await verificationService.processAadhaarZip(userId, zipBuffer, shareCode);

    res
      .status(StatusCodes.OK)
      .json({ message: 'Identity verified successfully.', identity_tier: 2 });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    if (error instanceof verificationService.VerificationError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    logger.error('Aadhaar verification exception:', error);
    next(error);
  }
};

export const verifySelfie = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    logSecurityEvent({
      event: SecurityEvent.IDENTITY_VERIFICATION_ATTEMPT,
      userId,
      ip: req.ip,
      provider: 'CAMERA_LIVENESS',
    });

    await verificationService.processSelfieLiveness(userId);

    res.status(StatusCodes.OK).json({ message: 'Live selfie verified successfully.' });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    logger.error('Selfie verification exception:', error);
    next(error);
  }
};
