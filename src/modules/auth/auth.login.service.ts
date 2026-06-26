import db from '../../database/knex.js';
import { verifyPassword } from './password.service.js';

export const loginWithEmail = async (email: string, password: string) => {
  const user = await db('users').where({ primary_email: email }).first();
  if (!user || !user.password_hash) {
    throw new Error('INVALID_CREDENTIALS');
  }

  const isValid = await verifyPassword(password, user.password_hash);
  if (!isValid) {
    throw new Error('INVALID_CREDENTIALS');
  }

  return user;
};
