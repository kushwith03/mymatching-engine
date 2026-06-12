import db from './src/database/knex.js';

async function debugMetadata() {
  try {
    const user = await db('users').where({ phone_number: '7022579580' }).first();
    if (!user) return console.log("User not found");

    const verification = await db('user_verifications')
      .where({ user_id: user.id, type: 'IDENTITY_GOV' })
      .first();

    if (!verification) return console.log("No verification found");

    console.log("Metadata Type:", typeof verification.metadata);
    console.log("Raw Metadata:", verification.metadata);

    if (typeof verification.metadata === 'string') {
      const parsed = JSON.parse(verification.metadata);
      console.log("Parsed Metadata Name:", parsed.verified_name);
    } else {
      console.log("Metadata Name:", verification.metadata?.verified_name);
    }
  } catch (error) {
    console.error(error);
  } finally {
    await db.destroy();
  }
}

debugMetadata();
