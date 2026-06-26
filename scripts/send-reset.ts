import { config } from 'dotenv';
config();

import db from '../src/database/knex.js';
import { generatePasswordResetToken } from '../src/modules/auth/auth.service.js';

async function run() {
  try {
    const user = await db('users').where('primary_email', 'like', '%kushwith%').first();
    if (!user) {
      console.log('No user found with kushwith in their email.');
      process.exit(0);
    }
    console.log(`Found user: ${user.primary_email}. Sending reset token...`);
    await generatePasswordResetToken(user.primary_email);
    console.log('Reset token generated and email sent!');
  } catch (err) {
    console.error(err);
  } finally {
    await db.destroy();
  }
}

run();
