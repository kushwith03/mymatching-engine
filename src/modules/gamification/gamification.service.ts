import { GamificationRepository } from './gamification.repository.js';
import { GamificationProfile, UserBadge } from './gamification.types.js';

export class GamificationService {
  private repository: GamificationRepository;

  constructor() {
    this.repository = new GamificationRepository();
  }

  async getProfileAndBadges(
    userId: string,
  ): Promise<{ profile: GamificationProfile; badges: UserBadge[] }> {
    let profile = await this.repository.getProfile(userId);
    if (!profile) {
      profile = await this.repository.createProfile(userId);
    }
    const badges = await this.repository.getBadges(userId);
    return { profile, badges };
  }

  async awardXP(
    userId: string,
    reason: 'HOST_ACTIVITY' | 'ATTEND_ACTIVITY' | 'PROFILE_COMPLETE',
  ): Promise<void> {
    let profile = await this.repository.getProfile(userId);
    if (!profile) {
      profile = await this.repository.createProfile(userId);
    }

    let xpDelta = 0;
    switch (reason) {
      case 'HOST_ACTIVITY':
        xpDelta = 50;
        break;
      case 'ATTEND_ACTIVITY':
        xpDelta = 20;
        break;
      case 'PROFILE_COMPLETE':
        xpDelta = 100;
        break;
    }

    const newXp = profile.xp + xpDelta;
    // Calculate new level: level 1 = 0, level 2 = 100, level 3 = 300, level n = (n-1)*100 + previous_level_req
    // Simple formula: Math.floor(Math.sqrt(newXp / 100)) + 1
    const newLevel = Math.floor(Math.sqrt(newXp / 50)) + 1;

    await this.repository.updateXPAndLevel(userId, xpDelta, newLevel);

    // Check for level-based badges
    if (newLevel >= 10) {
      await this.awardBadge(userId, 'LEVEL_10', 'Dedicated Member', 'Reached level 10.');
    }
    if (newLevel >= 50) {
      await this.awardBadge(userId, 'LEVEL_50', 'Elite Status', 'Reached level 50.', true);
    }
  }

  async recordActivityAttendance(userId: string): Promise<void> {
    let profile = await this.repository.getProfile(userId);
    if (!profile) {
      profile = await this.repository.createProfile(userId);
    }

    const now = new Date();
    const lastActivity = profile.last_activity_date;

    let currentStreak = profile.current_streak;
    let longestStreak = profile.longest_streak;

    if (lastActivity) {
      const daysSinceLast = Math.floor(
        (now.getTime() - lastActivity.getTime()) / (1000 * 3600 * 24),
      );
      if (daysSinceLast <= 7) {
        currentStreak += 1;
      } else if (daysSinceLast > 14) {
        currentStreak = 1; // reset streak if more than 2 weeks passed
      }
    } else {
      currentStreak = 1;
    }

    if (currentStreak > longestStreak) {
      longestStreak = currentStreak;
    }

    await this.repository.updateProfile(userId, {
      current_streak: currentStreak,
      longest_streak: longestStreak,
      last_activity_date: now,
    });

    if (currentStreak >= 3) {
      await this.awardBadge(
        userId,
        'STREAK_3',
        'Weekend Warrior',
        'Attended activities 3 weeks in a row.',
      );
    }
  }

  async awardBadge(
    userId: string,
    badgeType: string,
    name: string,
    description?: string,
    grantsElite: boolean = false,
  ): Promise<void> {
    const badge = await this.repository.awardBadge(userId, badgeType, name, description);
    if (badge && grantsElite) {
      await this.repository.updateProfile(userId, { is_elite: true });
    }
  }
}
