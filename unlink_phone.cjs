require('dotenv').config();
const { Client } = require('pg');
const client = new Client({ connectionString: process.env.DB_URL });

client.connect()
  .then(() => client.query("UPDATE users SET phone_number = NULL WHERE username ILIKE '%kushwith_03%'"))
  .then(res => {
    console.log('Unlinked phone numbers for rows:', res.rowCount);
    client.end();
  })
  .catch(err => {
    console.error(err);
    client.end();
  });
