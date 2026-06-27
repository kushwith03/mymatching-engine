import http from 'http';
import jwt from 'jsonwebtoken';
import { config } from 'dotenv';

config(); // Load .env file
const JWT_SECRET = process.env.JWT_ACCESS_SECRET || 'test_secret_for_local_dev';

const token = jwt.sign({ sub: '74b1d327-8518-4898-8724-42cba6fb46aa' }, JWT_SECRET, { expiresIn: '15m' });

const options = {
  hostname: 'localhost',
  port: 4000,
  path: '/v1/users/search?q=kush',
  method: 'GET',
  headers: {
    'Cookie': `access_token=${token}`
  }
};

const req = http.request(options, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  res.setEncoding('utf8');
  let rawData = '';
  res.on('data', (chunk) => { rawData += chunk; });
  res.on('end', () => {
    try {
      console.log('BODY:', rawData);
    } catch (e) {
      console.error(e.message);
    }
  });
});

req.on('error', (e) => {
  console.error(`Got error: ${e.message}`);
});

req.end();
