import db from '../database/knex.js';
import { generateTokens } from '../modules/auth/auth.service.js';
import { redisClient } from '../database/redis.js';
import { closeTrustWorker } from '../workers/trust.worker.js';

export const consoleLog = (...args: any[]) => {
  // Force logs to show up during jest run
  process.stdout.write(
    args.map((a) => (typeof a === 'object' ? JSON.stringify(a, null, 2) : a)).join(' ') + '\n',
  );
};

export interface E2ETestData {
  hostId: string;
  hostToken: string;
  participantId: string;
  participantToken: string;
}

export const setupE2ETestData = async (): Promise<E2ETestData> => {
  const [host] = await db('users')
    .insert({
      phone_number: '+18888888888',
      display_name: 'QA Host',
      identity_tier: 2,
    })
    .returning('*');
  const hostId = host.id;
  const hostToken = generateTokens(hostId).accessToken;

  const [participant] = await db('users')
    .insert({
      phone_number: '+17777777777',
      display_name: 'QA Participant',
      identity_tier: 1,
    })
    .returning('*');
  const participantId = participant.id;
  const participantToken = generateTokens(participantId).accessToken;

  return { hostId, hostToken, participantId, participantToken };
};

export const teardownE2ETestData = async (hostId: string, participantId: string) => {
  await db('activity_participants').where({ user_id: participantId }).del();
  await db('activities').whereIn('host_id', [hostId, participantId]).del();
  await db('users').whereIn('id', [hostId, participantId]).del();
  await db.destroy();
  try {
    await redisClient.disconnect();
    await closeTrustWorker();
  } catch {}
};
