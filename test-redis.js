import { createClient } from 'redis';

async function run() {
  const pubClient = createClient({ url: 'redis://localhost:6379' });
  await pubClient.connect();
  console.log('pubClient connected');

  const subClient = pubClient.duplicate();
  
  try {
    // In node-redis v4, duplicate() does not connect automatically!
    await subClient.subscribe('test-channel', (msg) => {
      console.log('Received:', msg);
    });
    console.log('Successfully subscribed without calling connect()??');
  } catch (err) {
    console.error('Error subscribing (missing connect?):', err.message);
  }

  process.exit(0);
}

run();
