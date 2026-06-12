import { getActivePolicies, recordAgreements, getMissingRequiredAgreements } from './legal.service.js';
import db from '../../database/knex.js';

async function testLegalService() {
  console.log('--- Testing Legal Service ---');
  
  try {
    // 1. Get active policies
    const policies = await getActivePolicies();
    console.log(`Found ${policies.length} active policies.`);
    policies.forEach(p => {
      console.log(`- ${p.title} (v${p.version}) [${p.policy_scope}] - Content length: ${p.content?.length}`);
    });

    if (policies.length === 0) {
      console.log('No policies found. Did you run the seed?');
      return;
    }

    // 2. Mock a user ID
    const userId = '00000000-0000-0000-0000-000000000000'; // Replace with a real user ID if testing against a real DB

    // 3. Check missing agreements
    // Note: This will fail if userId doesn't exist in users table if there are FK constraints
    // Let's just test the logic with a try-catch
    try {
      const missing = await getMissingRequiredAgreements(userId);
      console.log(`User ${userId} is missing ${missing.length} required agreements.`);
    } catch (e: any) {
      console.log('Missing agreements check failed (probably user_id FK constraint):', e.message);
    }

  } catch (error) {
    console.error('Test failed:', error);
  } finally {
    await db.destroy();
  }
}

testLegalService();
