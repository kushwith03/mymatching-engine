require('dotenv').config();
const { Client } = require('pg');
const client = new Client({ connectionString: process.env.DB_URL });

client.connect()
  .then(async () => {
    const res = await client.query("SELECT id FROM users WHERE username ILIKE '%kushwith_03%'");
    if (res.rowCount > 0) {
      const userId = res.rows[0].id;
      await client.query("DELETE FROM user_identities WHERE user_id = $1 AND provider = 'FIREBASE'", [userId]);
      console.log('Deleted FIREBASE identity for user.');
    } else {
      console.log('User not found.');
    }
    client.end();
  })
  .catch(err => {
    console.error(err);
    client.end();
  });
