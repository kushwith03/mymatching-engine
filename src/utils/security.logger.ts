import logger from './logger.js';

export enum SecurityEvent {
  LOGIN_SUCCESS = 'LOGIN_SUCCESS',
  LOGIN_FAILURE = 'LOGIN_FAILURE',
  OTP_SENT = 'OTP_SENT',
  OTP_VERIFICATION_FAILURE = 'OTP_VERIFICATION_FAILURE',
  LOGOUT = 'LOGOUT',
  TOKEN_REFRESH = 'TOKEN_REFRESH',
  TOKEN_REUSE_DETECTED = 'TOKEN_REUSE_DETECTED',
  IDENTITY_VERIFICATION_ATTEMPT = 'IDENTITY_VERIFICATION_ATTEMPT',
}

interface SecurityLogPayload {
  event: SecurityEvent;
  userId?: string;
  ip?: string;
  phone?: string;
  provider?: string;
  reason?: string;
  metadata?: any;
}

export const logSecurityEvent = (payload: SecurityLogPayload) => {
  const logMessage = `[SECURITY_AUDIT] ${payload.event} | User: ${payload.userId || 'N/A'} | IP: ${payload.ip || 'N/A'} | Details: ${payload.reason || ''}`;
  
  if (payload.event === SecurityEvent.TOKEN_REUSE_DETECTED || payload.event === SecurityEvent.LOGIN_FAILURE || payload.event === SecurityEvent.OTP_VERIFICATION_FAILURE) {
    logger.warn(logMessage, { security: true, ...payload });
  } else {
    logger.info(logMessage, { security: true, ...payload });
  }
};
