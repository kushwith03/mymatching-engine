import { Knex } from 'knex';

export const generateDemoDating = async (trx: Knex.Transaction, adminUserId: string, fakeUserIds: string[]) => {
  // 6. Create Dating Matches and Dating Chat Rooms
  const datingMatches = await trx('dating_matches').insert([
    {
      sender_id: fakeUserIds[0],
      receiver_id: adminUserId,
      status: 'ACCEPTED',
      is_mystery: false,
    },
    {
      sender_id: adminUserId,
      receiver_id: fakeUserIds[1],
      status: 'ACCEPTED',
      is_mystery: false,
    },
    {
      sender_id: adminUserId,
      receiver_id: fakeUserIds[2],
      status: 'ACCEPTED',
      is_mystery: true,
    },
    {
      sender_id: fakeUserIds[3],
      receiver_id: adminUserId,
      status: 'ACCEPTED',
      is_mystery: true,
    },
  ]).returning('*');

  for (const dMatch of datingMatches) {
    const partnerId = dMatch.sender_id === adminUserId ? dMatch.receiver_id : dMatch.sender_id;
    const [dRoom] = await trx('chat_rooms')
      .insert({
        type: 'DATING',
        reference_id: dMatch.id,
        is_sample_data: true,
      })
      .returning('id');

    await trx('chat_members').insert([
      { room_id: dRoom.id, user_id: adminUserId, joined_at: new Date() },
      { room_id: dRoom.id, user_id: partnerId, joined_at: new Date() },
    ]);

    await trx('chat_messages').insert([
      {
        room_id: dRoom.id,
        user_id: partnerId,
        content: dMatch.is_mystery 
          ? 'Excited to embark on this Mystery Challenge with you! ✨' 
          : 'Hey! Loved your profile. Up for coffee or badminton this weekend? 💕',
        is_sample_data: true,
      },
      {
        room_id: dRoom.id,
        user_id: adminUserId,
        content: dMatch.is_mystery 
          ? 'Me too! Can not wait to unlock the clues! 🕵️‍♀️☕' 
          : 'Hey! Thanks 😊 Absolutely, badminton sounds awesome!',
        is_sample_data: true,
      },
    ]);
  }

  // 7. Seed Mystery Challenges
  const activeMysteryMatch = datingMatches[2];
  const [activeChallenge] = await trx('mystery_challenges').insert({
    match_id: activeMysteryMatch.id,
    title: 'Secret Artisan Coffee Crawl',
    curator_notes: 'A curated 3-stage coffee adventure across Indiranagar.',
    total_stages: 3,
    current_stage: 1,
    category: 'COFFEE',
    status: 'ACTIVE',
    sender_accepted: true,
    receiver_accepted: true,
    reveal_stage: 'BLUR_20',
  }).returning('id');

  await trx('challenge_stages').insert([
    {
      challenge_id: activeChallenge.id,
      stage_number: 1,
      title: 'Clue 1: The Neon Roastery',
      hint_description: 'Find the artisanal café with the blue neon coffee cup near 100 Feet Road.',
      status: 'UNLOCKED',
      secret_location: trx.raw('ST_SetSRID(ST_MakePoint(77.6413, 12.9716), 4326)::geography'),
    },
    {
      challenge_id: activeChallenge.id,
      stage_number: 2,
      title: 'Clue 2: The Cinnamon Secret',
      hint_description: 'Ask the barista for the signature cinnamon honey cold brew.',
      status: 'LOCKED',
      secret_location: trx.raw('ST_SetSRID(ST_MakePoint(77.6420, 12.9720), 4326)::geography'),
    },
    {
      challenge_id: activeChallenge.id,
      stage_number: 3,
      title: 'Clue 3: Rooftop Rendezvous',
      hint_description: 'Head up the spiral staircase to table #4 under the fairy lights.',
      status: 'LOCKED',
      secret_location: trx.raw('ST_SetSRID(ST_MakePoint(77.6425, 12.9725), 4326)::geography'),
    },
  ]);

  const pendingMysteryMatch = datingMatches[3];
  const [pendingChallenge] = await trx('mystery_challenges').insert({
    match_id: pendingMysteryMatch.id,
    title: 'Sunset Rooftop Dinner Mystery',
    curator_notes: 'A surprise dinner mystery curated for foodies!',
    total_stages: 3,
    current_stage: 1,
    category: 'DINNER',
    status: 'INVITATION_PENDING',
    sender_accepted: true,
    receiver_accepted: false,
    reveal_stage: 'BLUR_20',
  }).returning('id');

  await trx('challenge_stages').insert([
    {
      challenge_id: pendingChallenge.id,
      stage_number: 1,
      title: 'Clue 1: The Hidden Garden',
      hint_description: 'Look for the Mediterranean restaurant entrance covered in ivy leaves.',
      status: 'LOCKED',
      secret_location: trx.raw('ST_SetSRID(ST_MakePoint(77.6350, 12.9600), 4326)::geography'),
    },
    {
      challenge_id: pendingChallenge.id,
      stage_number: 2,
      title: 'Clue 2: The Chef Secret Menu',
      hint_description: 'Mention the secret phrase "Starlight Special" to your server.',
      status: 'LOCKED',
      secret_location: trx.raw('ST_SetSRID(ST_MakePoint(77.6355, 12.9605), 4326)::geography'),
    },
    {
      challenge_id: pendingChallenge.id,
      stage_number: 3,
      title: 'Clue 3: Dessert & Reveal',
      hint_description: 'Enjoy dessert on the private terrace overlooking the city.',
      status: 'LOCKED',
      secret_location: trx.raw('ST_SetSRID(ST_MakePoint(77.6360, 12.9610), 4326)::geography'),
    },
  ]);

  return { datingMatchesCount: datingMatches.length, mysteryChallengesCount: 2 };
};
