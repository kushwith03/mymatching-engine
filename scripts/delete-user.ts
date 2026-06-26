import { config } from 'dotenv';
config();

import db from '../src/database/knex.js';

async function run() {
  try {
    const user = await db('users').where('primary_email', 'like', '%kushwith%').first();
    if (!user) {
      console.log('No user found with "kushwith" in their email.');
      process.exit(0);
    }
    console.log(`Found user: ${user.primary_email} (ID: ${user.id}). Deleting...`);
    
    // Hard delete the user (CASCADE will handle related records based on schema)
    const deletedCount = await db('users').where({ id: user.id }).del();
    
    if (deletedCount > 0) {
      console.log('User deleted successfully!');
    } else {
      console.log('User could not be deleted.');
    }
  } catch (err) {
    console.error('Error deleting user:', err);
  } finally {
    await db.destroy();
  }
}

run();
