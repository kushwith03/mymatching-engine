require('dotenv').config();
const { Client } = require('pg');
const client = new Client({ connectionString: process.env.DB_URL });

client.connect()
  .then(() => client.query("DELETE FROM users WHERE id = '41450a06-cabf-4536-b2a4-9910232dcea5'"))
  .then(res => {
    console.log('Deleted rows:', res.rowCount);
    client.end();
  })
  .catch(err => {
    console.error(err);
    client.end();
  });
