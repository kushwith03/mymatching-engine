import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';

/**
 * CSRF Protection via Custom Header Strategy
 * 
 * Why this fits JWT + HttpOnly Cookies:
 * CSRF relies on the browser automatically attaching cookies to cross-site requests.
 * However, browsers cannot add custom headers to cross-site requests (unless allowed by CORS).
 * By requiring a custom header on the server for state-changing methods, we ensure 
 * the request MUST have originated from our own client code, which is whitelisted via CORS.
 */
export const csrfProtection = (req: Request, res: Response, next: NextFunction) => {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  
  if (safeMethods.includes(req.method)) {
    return next();
  }

  // Require custom header for all mutation requests
  const csrfHeader = req.headers['x-csrf-protection'];

  if (!csrfHeader || csrfHeader !== '1') {
    return res.status(StatusCodes.FORBIDDEN).json({
      error: 'CSRF Protection: Missing or invalid X-CSRF-Protection header',
    });
  }

  next();
};
