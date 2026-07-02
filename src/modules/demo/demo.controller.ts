import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as demoService from './demo.service.js';
import * as userService from '../user/user.service.js';
import logger from '../../utils/logger.js';

export const generateDemoData = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(StatusCodes.FORBIDDEN).json({ error: 'Demo data management is disabled in production' });
    }

    const authUser = req.user;
    if (!authUser || !authUser.id) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Not authenticated' });
    }

    const dbUser = await userService.findById(authUser.id);
    if (!dbUser) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'User not found' });
    }

    // const allowedEmails = process.env.DEMO_ADMIN_EMAILS ? process.env.DEMO_ADMIN_EMAILS.split(',') : [];
    // if (!dbUser.primary_email || !allowedEmails.includes(dbUser.primary_email)) {
    //   return res.status(StatusCodes.FORBIDDEN).json({ error: 'User is not authorized to generate demo data' });
    // }

    const result = await demoService.generateDemoData(dbUser.username || dbUser.primary_email || 'unknown_user');
    res.status(StatusCodes.OK).json(result);
  } catch (error) {
    next(error);
  }
};

export const removeDemoData = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(StatusCodes.FORBIDDEN).json({ error: 'Demo data management is disabled in production' });
    }

    const authUser = req.user;
    if (!authUser || !authUser.id) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Not authenticated' });
    }

    const dbUser = await userService.findById(authUser.id);
    if (!dbUser) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'User not found' });
    }

    // const allowedEmails = process.env.DEMO_ADMIN_EMAILS ? process.env.DEMO_ADMIN_EMAILS.split(',') : [];
    // if (!dbUser.primary_email || !allowedEmails.includes(dbUser.primary_email)) {
    //   return res.status(StatusCodes.FORBIDDEN).json({ error: 'User is not authorized to remove demo data' });
    // }

    const result = await demoService.removeDemoData();
    res.status(StatusCodes.OK).json(result);
  } catch (error) {
    next(error);
  }
};

import { exec } from 'child_process';
import util from 'util';
const execPromise = util.promisify(exec);
import db from '../../database/knex.js';

export const deleteAccount = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(StatusCodes.FORBIDDEN).json({ error: 'Not allowed in production' });
    }
    const authUser = req.user;
    if (!authUser || !authUser.id) return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Not authenticated' });
    
    // Hard delete user to clear everything out via cascade
    await db('users').where({ id: authUser.id }).del();
    res.status(StatusCodes.OK).json({ success: true, message: 'Account deleted' });
  } catch (error) {
    next(error);
  }
};

export const resetDb = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(StatusCodes.FORBIDDEN).json({ error: 'Not allowed in production' });
    }
    
    // Run rollback all and then migrate latest
    await execPromise('npx knex migrate:rollback --all --knexfile src/database/knexfile.ts');
    const { stdout } = await execPromise('npx knex migrate:latest --knexfile src/database/knexfile.ts');
    
    res.status(StatusCodes.OK).json({ success: true, message: 'DB Reset successfully', output: stdout });
  } catch (error: any) {
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: error.message });
  }
};
