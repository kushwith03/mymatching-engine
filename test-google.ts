import dotenv from 'dotenv';
dotenv.config();
import db from './src/database/knex.js';
import * as identityService from './src/modules/auth/identity.service.js';

async function testResolveGoogle() {
  try {
    console.log("Testing resolveGoogleIdentity...");
    const profile = {
      id: 'google-test-id-123',
      email: 'google@example.com',
      email_verified: true,
      name: 'Google User',
      picture: 'https://example.com/pic.jpg'
    };
    const user = await identityService.resolveGoogleIdentity(profile);
    console.log("Resolved user via Google:", user);
  } catch (error) {
    console.error("ERROR resolving Google identity:", error);
  } finally {
    await db.destroy();
  }
}

testResolveGoogle();
