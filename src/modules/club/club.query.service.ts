import db from '../../database/knex.js';

export const getRecommendedClubs = async (userId: string, limit = 10) => {
  // 1. Get user interests
  const user = await db('users').where({ id: userId }).first();
  const interests = user?.interests || [];

  // 2. Query clubs matching user interests
  let query = db('clubs')
    .select('clubs.*')
    .select(
      db('club_members')
        .count('user_id')
        .whereRaw('club_members.club_id = clubs.id')
        .where('club_members.status', 'APPROVED')
        .as('member_count'),
    )
    .where({ deleted_at: null });

  if (interests.length > 0) {
    query = query.orderByRaw(
      `
      CASE 
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        WHEN category IN (${interests.map((_: any) => '?').join(',')}) THEN 1
        ELSE 0
      END DESC
    `,
      interests,
    );
  }

  // Fallback to member count sorting
  return query.orderBy('member_count', 'desc').limit(limit);
};
