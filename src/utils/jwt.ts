import jwt from 'jsonwebtoken';

export const verifyTokenQuietly = (token: string, secret: string): string | undefined => {
  try {
    const payload = jwt.verify(token, secret) as { sub: string };
    return payload.sub;
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('JWT Verification Failed:', (error as Error).message || error);
    }
  }
};
