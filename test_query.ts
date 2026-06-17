import { Client } from 'pg';

async function deleteUser() {
  const client = new Client({
    connectionString: 'postgresql://neondb_owner:npg_X8gtD3BvUCAW@ep-odd-bird-aoxzmda2-pooler.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require'
  });
  await client.connect();
  
  const res = await client.query('SELECT * FROM users LIMIT 1');
  if (res.rows.length > 0) {
    const user = res.rows[0];
    console.log(`Found user to remove: ID=${user.id}, Name=${user.display_name || 'N/A'}, Phone=${user.phone_number || 'N/A'}`);
    
    // We should delete with cascade or just delete the user (they probably have no other records anyway)
    await client.query('DELETE FROM users WHERE id = $1', [user.id]);
    console.log('User successfully deleted.');
  } else {
    console.log('No user found to delete.');
  }

  await client.end();
}

deleteUser().catch(console.error);
