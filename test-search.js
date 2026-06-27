import http from 'http';
import db from './src/database/knex.js';

async function testApi() {
  try {
    // Get Sakshi's ID to generate a token (or we can just mock it)
    // Actually, I can just generate a fake JWT using the exact JWT secret
    // But it's easier to just call the function directly to see if `searchGlobalUsers` is failing via the controller.
    console.log("No need to test via HTTP yet, let's check what `searchUsers` returns when passed Sakshi's ID.");
    const sakshi = await db('users').where({ username: 'sakshi_singh' }).first();
    const sakshiId = sakshi.id;
    console.log('Sakshi ID:', sakshiId);

    const query = `
      SELECT 
        u.id as user_id, 
        u.display_name, 
        u.username, 
        f.status as friendship_status
      FROM users u
      LEFT JOIN friendships f ON (f.user_id_1 = u.id AND f.user_id_2 = ?) OR (f.user_id_2 = u.id AND f.user_id_1 = ?)
      WHERE u.id != ?
        AND (u.username ILIKE ? OR u.display_name ILIKE ?)
        AND u.deleted_at IS NULL
      ORDER BY u.reliability_score DESC NULLS LAST
      LIMIT ?
    `;
    const likeQuery = '%kushwith %';
    const result = await db.raw(query, [sakshiId, sakshiId, sakshiId, likeQuery, likeQuery, 50]);
    console.log('Results when searched by Sakshi:', result.rows || result);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await db.destroy();
  }
}

testApi();
