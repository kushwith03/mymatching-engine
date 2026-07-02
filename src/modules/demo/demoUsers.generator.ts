import { Knex } from 'knex';

export const generateDemoUsers = async (trx: Knex.Transaction, adminUserId: string) => {
  // Ensure admin user has dating intent and location initialized for discovery
  const adminUser = await trx('users').where({ id: adminUserId }).first();
  const adminIntents = adminUser.active_intents || [];
  const updatedAdminIntents = adminIntents.includes('DATING') ? adminIntents : [...adminIntents, 'DATING'];
  await trx('users').where({ id: adminUserId }).update({
    active_intents: updatedAdminIntents,
    last_known_location: trx.raw(`ST_SetSRID(ST_MakePoint(77.6245, 12.9352), 4326)::geography`),
  });

  const bangaloreCoords = [
    [77.6345, 12.9452], // Koramangala nearby
    [77.6411, 12.9784], // Indiranagar
    [77.6096, 12.9756], // MG Road
    [77.6412, 12.9141], // HSR Layout
    [77.7499, 12.9698], // Whitefield
    [77.5946, 12.9716], // Cubbon Park
    [77.5806, 12.9308], // Jayanagar
    [77.5913, 12.9172], // JP Nagar
    [77.6771, 12.9279], // Bellandur
    [77.5505, 13.0012], // Malleshwaram
  ];

  const fakeUserIds: string[] = [];
  for (let i = 1; i <= 10; i++) {
    const [{ id }] = await trx('users')
      .insert({
        username: `demo_user_${i}_${Date.now()}`,
        display_name: `Demo User ${i}`,
        phone_number: `+91000000${Date.now().toString().slice(-4)}${i.toString().padStart(2, '0')}`,
        primary_email: `demo${i}_${Date.now()}@example.com`,
        reliability_score: 4.5 + (i % 5) * 0.08,
        completed_activities_count: 10 + i,
        identity_tier: 1,
        is_sample_data: true,
        gender: i % 2 === 0 ? 'FEMALE' : 'MALE',
        bio: `Hey! I love outdoor adventures, tennis, and casual coffee meetups. Excited to meet verified people on MyMatching!`,
        active_intents: ['DATING', 'SPORTS', 'EVENTS'],
        last_known_location: trx.raw(`ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography`, [
          bangaloreCoords[i - 1][0],
          bangaloreCoords[i - 1][1],
        ]),
        connection_preferences: JSON.stringify({
          interested_in: ['MALE', 'FEMALE'],
          min_age_preference: 18,
          max_age_preference: 50,
          max_distance_km: 25,
          min_required_rs: 3.5,
          is_mystery_opt_in: true,
          community_guidelines_accepted: true,
          age_confirmed: true,
        }),
      })
      .returning('id');
    fakeUserIds.push(id);
  }

  return fakeUserIds;
};
