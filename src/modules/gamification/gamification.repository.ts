import db from '../../database/knex.js';
import { GamificationProfile, UserBadge } from './gamification.types.js';

export class GamificationRepository {
  async getProfile(userId: string): Promise<GamificationProfile | undefined> {
    return db('gamification_profiles').where({ user_id: userId }).first();
  }

  async createProfile(userId: string): Promise<GamificationProfile> {
    const [profile] = await db('gamification_profiles').insert({ user_id: userId }).returning('*');
    return profile;
  }

  async updateProfile(
    userId: string,
    data: Partial<GamificationProfile>,
  ): Promise<GamificationProfile> {
    const [profile] = await db('gamification_profiles')
      .where({ user_id: userId })
      .update({ ...data, updated_at: db.fn.now() })
      .returning('*');
    return profile;
  }

  async getBadges(userId: string): Promise<UserBadge[]> {
    return db('user_badges').where({ user_id: userId }).orderBy('earned_at', 'desc');
  }

  async awardBadge(
    userId: string,
    badgeType: string,
    name: string,
    description?: string,
  ): Promise<UserBadge | null> {
    try {
      const [badge] = await db('user_badges')
        .insert({
          user_id: userId,
          badge_type: badgeType,
          name,
          description,
        })
        .returning('*');
      return badge;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      if (error.code === '23505') {
        // Unique violation
        return null; // Already has badge
      }
      throw error;
    }
  }

  async updateXPAndLevel(
    userId: string,
    xpDelta: number,
    newLevel: number,
  ): Promise<GamificationProfile> {
    const [profile] = await db('gamification_profiles')
      .where({ user_id: userId })
      .update({
        xp: db.raw('xp + ?', [xpDelta]),
        level: newLevel,
        updated_at: db.fn.now(),
      })
      .returning('*');
    return profile;
  }
}
