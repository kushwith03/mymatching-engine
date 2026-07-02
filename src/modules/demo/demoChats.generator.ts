import { Knex } from 'knex';

export const generateDemoChats = async (trx: Knex.Transaction, adminUserId: string, fakeUserIds: string[], insertedActivities: any[]) => {
  // 4. Create Chat Rooms and Messages for Activities
  for (const act of insertedActivities) {
    const [room] = await trx('chat_rooms')
      .insert({
        type: 'ACTIVITY',
        reference_id: act.id,
        is_sample_data: true,
      })
      .returning('id');

    await trx('chat_members').insert([
      { room_id: room.id, user_id: act.host_id, joined_at: new Date() },
      {
        room_id: room.id,
        user_id: act.host_id === adminUserId ? fakeUserIds[0] : adminUserId,
        joined_at: new Date(),
      },
    ]);

    await trx('chat_messages').insert([
      {
        room_id: room.id,
        user_id: act.host_id,
        content: 'Hey everyone, looking forward to this!',
        is_sample_data: true,
      },
      {
        room_id: room.id,
        user_id: act.host_id === adminUserId ? fakeUserIds[0] : adminUserId,
        content: 'Me too! See you there.',
        is_sample_data: true,
      },
    ]);
  }

  // 5. Create Notifications
  await trx('notifications').insert([
    {
      recipient_id: adminUserId,
      type: 'JOIN_REQUEST_APPROVED',
      title: 'Request Approved',
      body: 'You are in for Weekend Nandi Hills Trek!',
      metadata: { activity_id: insertedActivities[1].id },
      is_sample_data: true,
    },
    {
      recipient_id: adminUserId,
      type: 'NEW_JOIN_REQUEST',
      title: 'New Join Request',
      body: 'Demo User 2 wants to join your Badminton Match.',
      metadata: { activity_id: insertedActivities[0].id, request_id: 'fake-request' },
      is_sample_data: true,
    },
  ]);
};
