import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as legalService from './legal.service.js';
import logger from '../../utils/logger.js';
import { AuthRequest } from '../../middleware/auth.js';

export const getActivePolicies = async (req: Request, res: Response) => {
  try {
    const policies = await legalService.getActivePolicies();
    res.status(StatusCodes.OK).json(policies);
  } catch (error) {
    logger.error('Error fetching active policies', error);
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: 'Failed to fetch policies' });
  }
};

export const getUserAgreements = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Unauthorized' });
    }

    const agreements = await legalService.getUserAgreements(userId);
    res.status(StatusCodes.OK).json(agreements);
  } catch (error) {
    logger.error('Error fetching user agreements', error);
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: 'Failed to fetch agreements' });
  }
};

export const recordAgreements = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Unauthorized' });
    }

    const { policyIds } = req.body;
    if (!Array.isArray(policyIds) || policyIds.length === 0) {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: 'policyIds array is required' });
    }

    const ipAddress = req.ip;
    const userAgent = req.headers['user-agent'];

    await legalService.recordAgreements(userId, policyIds, ipAddress, userAgent);
    
    res.status(StatusCodes.CREATED).json({ message: 'Agreements recorded successfully' });
  } catch (error: any) {
    logger.error('Error recording agreements', error);
    res.status(StatusCodes.BAD_REQUEST).json({ error: error.message || 'Failed to record agreements' });
  }
};

export const getMissingAgreements = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Unauthorized' });
    }

    const missing = await legalService.getMissingRequiredAgreements(userId);
    res.status(StatusCodes.OK).json(missing);
  } catch (error) {
    logger.error('Error checking missing agreements', error);
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: 'Failed to check missing agreements' });
  }
};
