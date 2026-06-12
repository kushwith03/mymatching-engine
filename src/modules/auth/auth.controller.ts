import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import db from '../../database/knex.js';
import * as authService from './auth.service.js';
import * as userService from '../user/user.service.js';
import * as trustService from '../trust/trust.service.js';
import * as trustTierService from '../trust/trust.tier.service.js';
import * as legalService from '../legal/legal.service.js';
import { TrustEventType } from '../trust/trust.types.js';
import { AuthRequest } from '../../middleware/auth.js';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const,
};

export const requestOTP = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone } = req.body;
    const code = authService.generateOTP();
    await authService.storeOTP(phone, code);
    
    res.status(StatusCodes.OK).json({ message: 'OTP sent successfully' });
  } catch (error) {
    next(error);
  }
};

export const verifyOTP = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { phone, code } = req.body;
    const isValid = await authService.verifyOTP(phone, code);

    if (!isValid) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Invalid or expired OTP' });
    }

    const currentUserId = req.user?.id;

    const user = await db.transaction(async (trx) => {
      // 1. Check if phone is already associated with an identity
      const existingIdentity = await userService.findIdentity('OTP', phone);
      const phoneOwner = await userService.findByPhoneNumber(phone);

      let resolvedUser;
      if (currentUserId) {
        // --- SCENARIO B: LINKING PHONE TO LOGGED-IN ACCOUNT ---
        
        // Check for phone collision
        if (phoneOwner && phoneOwner.id !== currentUserId) {
          throw new Error('PHONE_COLLISION');
        }

        // Link identity if not already linked
        if (!existingIdentity) {
          await userService.linkIdentity(currentUserId, 'OTP', phone, null, trx);
        }

        // Update user record
        await userService.update(currentUserId, { phone_number: phone }, trx);
        await trustTierService.recalculateIdentityTier(currentUserId, trx);
        resolvedUser = await userService.findById(currentUserId);

      } else {
        // --- STANDARD LOGIN / SIGNUP ---
        
        if (phoneOwner) {
          // Returning user. Ensure OTP identity exists (legacy or consistency fix)
          if (!existingIdentity) {
            await userService.linkIdentity(phoneOwner.id, 'OTP', phone, null, trx);
          }
          
          await trustTierService.recalculateIdentityTier(phoneOwner.id, trx);
          resolvedUser = await userService.findById(phoneOwner.id);
        } else {
          // New User provisioning
          const newUser = await userService.create(phone, null, null, null, trx);
          await userService.linkIdentity(newUser.id, 'OTP', phone, null, trx);
          await trustTierService.recalculateIdentityTier(newUser.id, trx);
          
          await trustService.logTrustEvent({
            user_id: newUser.id,
            event_type: TrustEventType.ACCOUNT_CREATED,
            points_delta: 0,
            reason: 'Welcome to MyMatching',
          });

          resolvedUser = newUser;
        }
      }

      // Automatically record acceptance of all active required policies
      const activeRequiredPolicies = await trx('policies')
        .where({ is_active: true, policy_scope: 'GLOBAL_REQUIRED' });
      
      const agreements = activeRequiredPolicies.map((policy) => ({
        user_id: (resolvedUser as any).id,
        policy_id: policy.id,
        policy_version: policy.version,
        ip_address: req.ip,
        user_agent: req.headers['user-agent'],
      }));

      if (agreements.length > 0) {
        // Use onConflict to avoid duplicate agreements for the same version
        await trx('user_agreements')
          .insert(agreements)
          .onConflict(['user_id', 'policy_id', 'policy_version'])
          .ignore();
      }

      return resolvedUser as any;
    });

    if (!user) throw new Error('Failed to resolve user');

    const { accessToken, refreshToken } = authService.generateTokens(user.id);
    await authService.storeRefreshToken(user.id, refreshToken);

    res.cookie('access_token', accessToken, COOKIE_OPTIONS);
    res.cookie('refresh_token', refreshToken, {
      ...COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(StatusCodes.OK).json({ user });
  } catch (error: any) {
    if (error.message === 'PHONE_COLLISION') {
      return res.status(StatusCodes.CONFLICT).json({ error: 'Phone number already associated with another account.' });
    }
    next(error);
  }
};

export const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.refresh_token;
    if (!token) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Refresh token missing' });
    }

    const userId = await authService.verifyRefreshToken(token);
    if (!userId) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Invalid refresh token' });
    }

    // Rotate tokens
    await authService.revokeRefreshToken(token);
    const { accessToken, refreshToken } = authService.generateTokens(userId);
    await authService.storeRefreshToken(userId, refreshToken);

    res.cookie('access_token', accessToken, COOKIE_OPTIONS);
    res.cookie('refresh_token', refreshToken, {
      ...COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(StatusCodes.OK).json({ message: 'Token refreshed' });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.refresh_token;
    if (token) {
      await authService.revokeRefreshToken(token);
    }

    res.clearCookie('access_token', COOKIE_OPTIONS);
    res.clearCookie('refresh_token', COOKIE_OPTIONS);
    // Also clear the legacy oauth_state cookie just in case it exists from previous versions
    res.clearCookie('oauth_state', COOKIE_OPTIONS);
    
    res.status(StatusCodes.OK).json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req: any, res: Response, next: NextFunction) => {
  try {
    const user = await userService.findById(req.user.id);
    if (!user) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'User not found' });
    }
    
    let verification_details = null;
    if (user.identity_tier >= 2) {
      const verification = await db('user_verifications')
        .where({ user_id: user.id, status: 'VERIFIED' })
        .orderBy('verified_at', 'desc')
        .first();
        
      if (verification) {
        // Harden metadata parsing
        let metadata = verification.metadata;
        if (typeof metadata === 'string') {
          try {
            metadata = JSON.parse(metadata);
          } catch (e) {
            metadata = {};
          }
        }

        // Only expose safe details to the frontend
        verification_details = {
          status: verification.status,
          provider: verification.provider,
          verified_at: verification.verified_at,
          verified_name: metadata?.verified_name,
          verified_age: metadata?.verified_age,
          verified_dob: metadata?.verified_dob,
          verified_gender: metadata?.verified_gender,
          verified_masked_id: metadata?.verified_masked_id,
        };
      }
    }

    res.status(StatusCodes.OK).json({ 
      user: {
        ...user,
        verification_details
      }
    });
  } catch (error) {
    next(error);
  }
};
