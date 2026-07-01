import { Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';

export interface DatingErrorHandlerOptions {
  notFoundMessage?: string;
  defaultStatus?: number;
}

/**
 * Centralized error handler utility for dating module controllers.
 * Abstracts repetitive Zod validation checks and domain-specific exception handling.
 */
export const handleDatingControllerError = (
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  error: any,
  options?: DatingErrorHandlerOptions,
): void => {
  if (error instanceof z.ZodError) {
    res.status(StatusCodes.BAD_REQUEST).json({ success: false, error: error.issues[0].message });
    return;
  }

  const notFoundMessages = [
    'DATING_PROFILE_NOT_FOUND',
    'PROFILE_NOT_FOUND',
    'CHALLENGE_NOT_FOUND',
    'MATCH_NOT_FOUND',
    'PARTNER_NOT_FOUND',
  ];

  if (notFoundMessages.includes(error?.message)) {
    let msg = error.message;
    if (error.message === 'DATING_PROFILE_NOT_FOUND' || error.message === 'PROFILE_NOT_FOUND') {
      msg = options?.notFoundMessage || 'Profile not found';
    }
    res.status(StatusCodes.NOT_FOUND).json({ success: false, error: msg });
    return;
  }

  if (
    error?.message === 'UNAUTHORIZED' ||
    (typeof error?.message === 'string' && error.message.startsWith('Unauthorized:'))
  ) {
    res.status(StatusCodes.NOT_FOUND).json({ success: false, error: error.message });
    return;
  }

  if (error?.name === 'DatingChatError') {
    const status =
      error.message.includes('Unauthorized') ||
      error.message.includes('exclusively for') ||
      error.message.includes('not a participant')
        ? StatusCodes.FORBIDDEN
        : StatusCodes.BAD_REQUEST;
    res.status(status).json({ success: false, error: error.message });
    return;
  }

  const badRequestMessages = [
    'Dating profile already exists for this user',
    'AGE_VERIFICATION_REQUIRED',
    'SELFIE_VERIFICATION_REQUIRED',
    'PHONE_VERIFICATION_REQUIRED',
    'GUIDELINES_ACCEPTANCE_REQUIRED',
    'INSUFFICIENT_RELIABILITY_SCORE',
    'MUST_OPT_IN_TO_MYSTERY_CHALLENGE',
    'NO_COMPATIBLE_CANDIDATE_FOUND',
    'CHALLENGE_NOT_PENDING',
    'CHALLENGE_NOT_ACTIVE',
    'MEETING_POINT_NOT_SET',
    'Cannot match with yourself',
    'Cannot swipe on yourself',
    'Both users must have an active Dating Profile',
    'Match request or relationship already exists between these users',
  ];

  if (
    badRequestMessages.includes(error?.message) ||
    (typeof error?.message === 'string' &&
      (error.message.startsWith('TOO_FAR_FROM_VENUE:') ||
        error.message.startsWith('Match is already in')))
  ) {
    res.status(StatusCodes.BAD_REQUEST).json({ success: false, error: error.message });
    return;
  }

  const status = options?.defaultStatus || StatusCodes.INTERNAL_SERVER_ERROR;
  res.status(status).json({
    success: false,
    error: error?.message || 'Internal server error',
  });
};
