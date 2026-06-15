import dotenv from 'dotenv';
dotenv.config();
import db from './src/database/knex.js';
import * as userService from './src/modules/user/user.service.js';

async function testUserCreation() {
  try {
    console.log("Testing user creation...");
    const newUser = await userService.create(null, 'test@example.com', 'Test User', null);
    console.log("User created successfully:", newUser);
  } catch (error) {
    console.error("ERROR creating user:", error);
  } finally {
    await db.destroy();
  }
}

testUserCreation();
