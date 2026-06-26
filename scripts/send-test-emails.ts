import { config } from 'dotenv';
config();

import db from '../src/database/knex.js';
import { generatePasswordResetToken } from '../src/modules/auth/auth.service.js';
import { sendWelcomeEmail } from '../src/modules/email/email.service.js';

async function run() {
  try {
    const user = await db('users').where('primary_email', 'like', '%kushwith03%').first();
    if (!user) {
      console.log('No user found with kushwith03 in their email.');
      process.exit(0);
    }
    console.log(`Found user: ${user.primary_email}. Sending test emails...`);
    
    console.log('Sending Welcome Email...');
    await sendWelcomeEmail(user.primary_email, user.first_name || 'Kushwith');
    
    console.log('Generating and sending Password Reset Email...');
    await generatePasswordResetToken(user.primary_email);
    
    console.log('Both emails dispatched successfully!');
  } catch (err) {
    console.error(err);
  } finally {
    await db.destroy();
  }
}

run();
