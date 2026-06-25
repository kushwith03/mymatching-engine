import db from './src/database/knex.js';

async function deleteUser() {
  try {
    let user = await db('users').where('username', 'Kushwith_03').first();
    if (!user) {
      user = await db('users').where('display_name', 'Kushwith_03')
        .orWhere('display_name', 'like', '%Kushwith_03%')
        .orWhere('username', 'like', '%Kushwith%').first();
    }
    
    if (user) {
      console.log('Found user:', user.username, 'ID:', user.id);
      
      // Delete verifications
      await db('user_verifications').where('user_id', user.id).del();
      console.log('Deleted user verifications');

      // Delete identities
      await db('user_identities').where('user_id', user.id).del();
      console.log('Deleted user identities');
      
      // Update phone number and trust tier
      await db('users').where('id', user.id).update({
        phone_number: null,
        identity_tier: 0
      });
      console.log('Reset user phone number and identity tier to 0');
      
    } else {
      console.log('User Kushwith_03 not found in database.');
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await db.destroy();
  }
}

deleteUser();
