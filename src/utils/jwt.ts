import jwt from 'jsonwebtoken';

export const verifyTokenQuietly = (token: string, secret: string): string | undefined => {
  try {
    const payload = jwt.verify(token, secret) as { sub: string };
    return payload.sub;
  } catch (error) {
    console.warn('JWT Verification Failed:', error);
  }
};
