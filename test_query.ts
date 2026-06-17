import 'dotenv/config';
import { listMarketplace } from './src/modules/activity/activity.query.service.js';

async function run() {
  try {
    console.log('Fetching activities...');
    const result = await listMarketplace({ latitude: 28.6139, longitude: 77.2090, distance_meters: 500000 });
    console.log(`Success! Found ${result.activities.length} activities.`);
    process.exit(0);
  } catch (err) {
    console.error('Error fetching activities:');
    console.error(err);
    process.exit(1);
  }
}

run();
