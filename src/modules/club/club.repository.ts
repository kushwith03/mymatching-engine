import db from '../../database/knex.js';
import { Club, ClubMember, ClubFeedPost } from './club.types.js';

export const createClub = async (data: Partial<Club>): Promise<Club> => {
  const [club] = await db('clubs').insert(data).returning('*');
  return club;
};

export const findClubById = async (id: string): Promise<Club | undefined> => {
  return db('clubs').where({ id, deleted_at: null }).first();
};

export const findClubBySlug = async (slug: string): Promise<Club | undefined> => {
  return db('clubs').where({ slug, deleted_at: null }).first();
};

export const updateClub = async (id: string, data: Partial<Club>): Promise<Club> => {
  const [updated] = await db('clubs')
    .where({ id })
    .update({ ...data, updated_at: db.fn.now() })
    .returning('*');
  return updated;
};

export const listClubs = async (
  filters: { category?: string; city?: string; query?: string },
  limit = 20,
  offset = 0,
): Promise<{ clubs: Club[]; total: number }> => {
  let queryBuilder = db('clubs').where({ deleted_at: null });

  if (filters.category) {
    queryBuilder = queryBuilder.where({ category: filters.category });
  }
  if (filters.city) {
    queryBuilder = queryBuilder.whereRaw('LOWER(city) = ?', [filters.city.toLowerCase()]);
  }
  if (filters.query) {
    queryBuilder = queryBuilder.whereRaw('LOWER(name) LIKE ?', [
      `%${filters.query.toLowerCase()}%`,
    ]);
  }

  // Add members count subquery and order
  const clubs = await queryBuilder
    .select('clubs.*')
    .select(db.raw('count(*) over() as total_count'))
    .select(
      db('club_members')
        .count('user_id')
        .whereRaw('club_members.club_id = clubs.id')
        .where('club_members.status', 'APPROVED')
        .as('member_count'),
    )
    .orderBy('created_at', 'desc')
    .limit(limit)
    .offset(offset);

  const total = clubs.length > 0 ? Number(clubs[0].total_count) : 0;

  // Remove total_count from results to avoid data leaking
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const cleanedClubs = clubs.map(({ total_count, ...club }) => club);

  return { clubs: cleanedClubs as Club[], total };
};

export const addMember = async (data: ClubMember): Promise<ClubMember> => {
  const [member] = await db('club_members')
    .insert(data)
    .onConflict(['club_id', 'user_id'])
    .merge() // update status/role if exists
    .returning('*');
  return member;
};

export const updateMemberStatus = async (
  clubId: string,
  userId: string,
  updates: Partial<ClubMember>,
): Promise<ClubMember> => {
  const [member] = await db('club_members')
    .where({ club_id: clubId, user_id: userId })
    .update(updates)
    .returning('*');
  return member;
};

export const removeMember = async (clubId: string, userId: string): Promise<void> => {
  await db('club_members').where({ club_id: clubId, user_id: userId }).del();
};

export const getMember = async (
  clubId: string,
  userId: string,
): Promise<ClubMember | undefined> => {
  return db('club_members').where({ club_id: clubId, user_id: userId }).first();
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const listMembers = async (clubId: string): Promise<any[]> => {
  return db('club_members')
    .join('users', 'club_members.user_id', 'users.id')
    .where({ 'club_members.club_id': clubId })
    .select(
      'club_members.*',
      'users.display_name',
      'users.username',
      'users.profile_photo_url as profile_picture_url',
    )
    .orderBy('club_members.joined_at', 'desc');
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const getUserClubs = async (userId: string): Promise<any[]> => {
  return db('clubs')
    .join('club_members', 'clubs.id', 'club_members.club_id')
    .where({
      'club_members.user_id': userId,
      'club_members.status': 'APPROVED',
      'clubs.deleted_at': null,
    })
    .select('clubs.*', 'club_members.role as my_role');
};

export const createFeedPost = async (data: Partial<ClubFeedPost>): Promise<ClubFeedPost> => {
  const [post] = await db('club_feed_posts').insert(data).returning('*');
  return post;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const getFeedPosts = async (clubId: string, limit = 20, offset = 0): Promise<any[]> => {
  return db('club_feed_posts')
    .join('users', 'club_feed_posts.author_id', 'users.id')
    .where({ 'club_feed_posts.club_id': clubId, 'club_feed_posts.deleted_at': null })
    .select(
      'club_feed_posts.*',
      'users.display_name as author_name',
      'users.username as author_username',
      'users.profile_photo_url as author_avatar',
    )
    .orderBy('club_feed_posts.created_at', 'desc')
    .limit(limit)
    .offset(offset);
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const getClubActivities = async (clubId: string): Promise<any[]> => {
  return db('activities')
    .where({ club_id: clubId, deleted_at: null })
    .orderBy('start_time', 'asc')
    .limit(20);
};
