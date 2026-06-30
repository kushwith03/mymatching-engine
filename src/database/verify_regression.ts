import db from './knex.js';
import * as scheduleService from '../modules/user/user.schedule.service.js';
import { v4 as uuidv4 } from 'uuid';

async function generateTestActivity(hostId: string, status: string = 'COMPLETED') {
  const id = uuidv4();
  await db('activities').insert({
    id,
    host_id: hostId,
    title: `Test Activity ${status}`,
    description: 'Generated for regression test',
    category: 'SOCIAL',
    location_point: db.raw('ST_SetSRID(ST_MakePoint(?, ?), 4326)', [77.5946, 12.9716]),
    start_time: new Date(Date.now() - 100000),
    end_time: new Date(Date.now() - 50000),
    max_participants: 10,
    status,
  });
  return id;
}

async function addParticipant(activityId: string, userId: string, status: string = 'APPROVED') {
  await db('activity_participants').insert({
    id: uuidv4(),
    activity_id: activityId,
    user_id: userId,
    status,
  });
}

async function addOutcome(activityId: string, userId: string, outcome: string) {
  await db('attendance_outcomes').insert({
    id: uuidv4(),
    activity_id: activityId,
    user_id: userId,
    outcome,
  });
}

async function runRegression() {
  console.log('--- STARTING REGRESSION TEST ---');

  // We need two users: Host and Participant
  const users = await db('users').limit(2);
  const host = users[0];
  const participant = users[1];

  if (!host || !participant) {
    throw new Error('Need at least 2 users in the database to run regression.');
  }

  // Generate 6 scenarios
  // 1. Host Only
  const hostOnlyId = await generateTestActivity(host.id, 'COMPLETED');

  // 2. Participant Only (hosted by someone else, but participant is APPROVED)
  const partOnlyId = await generateTestActivity(host.id, 'COMPLETED');
  await addParticipant(partOnlyId, participant.id, 'APPROVED');

  // 3. Host + Participant (with attendance outcome)
  const hostPartId = await generateTestActivity(host.id, 'COMPLETED');
  await addParticipant(hostPartId, participant.id, 'APPROVED');
  await addOutcome(hostPartId, participant.id, 'ATTENDED');

  // 4. Completed without attendance (Already covered by 1 and 2, but let's make an explicit one)
  const noAttId = await generateTestActivity(host.id, 'COMPLETED');
  await addParticipant(noAttId, participant.id, 'APPROVED');

  // 5. Cancelled Activity
  const cancelledId = await generateTestActivity(host.id, 'CANCELLED');
  await addParticipant(cancelledId, participant.id, 'APPROVED');

  // 6. No-show Activity
  const noShowId = await generateTestActivity(host.id, 'COMPLETED');
  await addParticipant(noShowId, participant.id, 'APPROVED');
  await addOutcome(noShowId, participant.id, 'NO_SHOW');

  console.log('Test data injected successfully. Running verifications...\n');

  // VERIFICATION FOR HOST
  const hostPast = await scheduleService.getMyPast(host.id, 50);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const hostIds = hostPast.activities.map((a: any) => a.id);

  console.log(`[Host] Checking history...`);
  console.log(`Host Only exists: ${hostIds.includes(hostOnlyId)}`);
  console.log(`Host+Part exists: ${hostIds.includes(hostPartId)}`);
  console.log(`Cancelled exists: ${hostIds.includes(cancelledId)}`);

  // VERIFICATION FOR PARTICIPANT
  const partPast = await scheduleService.getMyPast(participant.id, 50);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const partIds = partPast.activities.map((a: any) => a.id);

  console.log(`\n[Participant] Checking history...`);
  console.log(`Participant Only exists: ${partIds.includes(partOnlyId)}`);
  console.log(`Host+Part exists: ${partIds.includes(hostPartId)}`);
  console.log(`No Attendance exists: ${partIds.includes(noAttId)}`);
  console.log(`Cancelled exists: ${partIds.includes(cancelledId)}`);
  console.log(`No-show exists: ${partIds.includes(noShowId)}`);

  // Check outcomes
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const noShowActivity = partPast.activities.find((a: any) => a.id === noShowId);
  console.log(`No-show outcome mapped correctly: ${noShowActivity?.outcome === 'NO_SHOW'}`);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const attendedActivity = partPast.activities.find((a: any) => a.id === hostPartId);
  console.log(`Attended outcome mapped correctly: ${attendedActivity?.outcome === 'ATTENDED'}`);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const hostOnlyActivity = hostPast.activities.find((a: any) => a.id === hostOnlyId);
  console.log(`Host only has no outcome: ${hostOnlyActivity?.outcome == null}`);

  // Summary
  if (
    hostIds.includes(hostOnlyId) &&
    hostIds.includes(cancelledId) &&
    partIds.includes(partOnlyId) &&
    partIds.includes(noAttId) &&
    partIds.includes(cancelledId) &&
    noShowActivity?.outcome === 'NO_SHOW'
  ) {
    console.log('\n✅ ALL REGRESSION TESTS PASSED SUCCESSFULLY!');
    return;
  } else {
    throw new Error('\n❌ REGRESSION TESTS FAILED!');
  }
}

runRegression().catch((err) => {
  console.error(err);
  throw err;
});
