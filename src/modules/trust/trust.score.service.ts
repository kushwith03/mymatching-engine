import * as trustRepository from './trust.repository.js';
import { TrustEventType, TRUST_CONFIG } from './trust.types.js';

export const logTrustEvent = async (params: {
  user_id: string;
  event_type: TrustEventType;
  points_delta: number;
  reason?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trx?: any;
}) => {
  const user = await trustRepository.findUserForUpdate(params.user_id, params.trx);
  if (!user) throw new Error('User not found');

  const previousScore = parseFloat(user.reliability_score || TRUST_CONFIG.DEFAULT_SCORE);
  const newScore = Math.min(5.0, Math.max(0.0, previousScore + params.points_delta));

  await trustRepository.createHistoryEntry(
    {
      user_id: params.user_id,
      event_type: params.event_type,
      points_delta: params.points_delta,
      previous_score: previousScore,
      new_score: newScore,
      reason: params.reason,
      metadata: params.metadata ? JSON.stringify(params.metadata) : null,
    },
    params.trx,
  );

  await trustRepository.updateUserScore(params.user_id, newScore, params.trx);

  return newScore;
};
