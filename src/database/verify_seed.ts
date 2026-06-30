import db from './knex.js';
import * as clubRepo from '../modules/club/club.repository.js';

async function run() {
  console.log('--- Verifying Clubs ---');
  const clubsResult = await clubRepo.listClubs({}, 10, 0);
  console.log(`✅ Total Clubs: ${clubsResult.total}`);
  if (clubsResult.total === 0) throw new Error('No clubs found');

  const firstClub = clubsResult.clubs[0];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  console.log(`Sample Club: ${firstClub.name} (Members: ${(firstClub as any).member_count})`);

  console.log('\n--- Verifying Members ---');
  const members = await clubRepo.listMembers(firstClub.id);
  console.log(`✅ Club ${firstClub.name} has ${members.length} members`);
  if (members.length === 0) throw new Error('No members found');

  console.log('\n--- Verifying Feed Posts ---');
  const feed = await clubRepo.getFeedPosts(firstClub.id);
  console.log(`✅ Club ${firstClub.name} has ${feed.length} feed posts`);

  console.log('\n--- Verifying Activities ---');
  const activities = await clubRepo.getClubActivities(firstClub.id);
  console.log(`✅ Club ${firstClub.name} has ${activities.length} upcoming activities`);

  console.log('\n--- Verifying Chat Rooms ---');
  const chatRoom = await db('chat_rooms')
    .where({ type: 'CLUB', reference_id: firstClub.id })
    .first();
  console.log(`✅ Chat Room ID: ${chatRoom?.id}`);

  const chatMembers = await db('chat_members').where({ room_id: chatRoom?.id });
  console.log(`✅ Chat Room has ${chatMembers.length} synced members`);

  if (chatMembers.length === 0) throw new Error('Chat members not synced');

  console.log('\n✅ ALL CLUB FLOWS VERIFIED SUCCESSFULLY');
  return;
}

run().catch((err) => {
  console.error(err);
  throw err;
});
