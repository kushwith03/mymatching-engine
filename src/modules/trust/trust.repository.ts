import db from '../../database/knex.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const findUserForUpdate = async (userId: string, trx?: any) => {
  const connection = trx || db;
  return await connection('users').where({ id: userId }).forUpdate().first();
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const updateUserScore = async (userId: string, newScore: number, trx?: any) => {
  const connection = trx || db;
  await connection('users').where({ id: userId }).update({
    reliability_score: newScore,
    updated_at: new Date(),
  });
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const createHistoryEntry = async (data: any, trx?: any) => {
  const connection = trx || db;
  await connection('trust_history').insert(data);
};

export const getHistory = async (userId: string, limit = 50) => {
  return await db('trust_history')
    .where({ user_id: userId })
    .orderBy('created_at', 'desc')
    .limit(limit);
};
