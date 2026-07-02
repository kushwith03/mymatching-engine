import { Knex } from 'knex';

export const generateDemoGroups = async (trx: Knex.Transaction, adminUserId: string, fakeUserIds: string[]) => {
  const group1 = await trx('groups')
    .insert({
      name: 'Bangalore Badminton Club',
      description: 'A club for badminton enthusiasts in Bangalore.',
      is_private: false,
      is_sample_data: true,
    })
    .returning('id');
    
  const group2 = await trx('groups')
    .insert({
      name: 'Weekend Trekkers',
      description: 'We hike every weekend!',
      is_private: false,
      is_sample_data: true,
    })
    .returning('id');

  // Add memberships
  await trx('group_memberships').insert([
    { group_id: group1[0].id, user_id: adminUserId, role: 'ADMIN' },
    { group_id: group1[0].id, user_id: fakeUserIds[0], role: 'MEMBER' },
    { group_id: group2[0].id, user_id: adminUserId, role: 'MEMBER' },
    { group_id: group2[0].id, user_id: fakeUserIds[1], role: 'ADMIN' },
  ]);
};
