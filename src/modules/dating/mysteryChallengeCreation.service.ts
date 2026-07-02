import db from '../../database/knex.js';
import * as datingMatchRepository from './datingMatch.repository.js';
import { MysteryChallenge } from './dating.types.js';

export const createChallengeForMatch = async (
  matchId: string,
  title: string,
  stages: Array<{
    stageNumber: number;
    title: string;
    hintDescription: string;
    lat: number;
    lng: number;
  }>,
): Promise<MysteryChallenge> => {
  return db.transaction(async (trx) => {
    const match = await datingMatchRepository.findMatchById(matchId, trx);
    if (!match || !match.is_mystery) {
      throw new Error('Match is not configured as a Mystery Challenge');
    }

    const challenge = await datingMatchRepository.createMysteryChallenge(
      {
        match_id: matchId,
        title,
        total_stages: stages.length,
        current_stage: 1,
      },
      trx,
    );

    for (const stage of stages) {
      await datingMatchRepository.createChallengeStage(
        {
          challenge_id: challenge.id,
          stage_number: stage.stageNumber,
          title: stage.title,
          hint_description: stage.hintDescription,
          latitude: stage.lat,
          longitude: stage.lng,
          status: stage.stageNumber === 1 ? 'UNLOCKED' : 'LOCKED',
        },
        trx,
      );
    }

    return challenge;
  });
};
