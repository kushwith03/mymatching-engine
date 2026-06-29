import db from '../../database/knex.js';
import { NotificationType } from '../notification/notification.types.js';

export const dispatchAnnouncement = async (
  clubId: string,
  userId: string,
  payloadContent: string,
  postId: string,
  clubName: string,
) => {
  try {
    const members = await db('club_members')
      .where({ club_id: clubId, status: 'APPROVED' })
      .whereNot('user_id', userId)
      .select('user_id');

    const notifications = members.map((m) => ({
      recipient_id: m.user_id,
      actor_id: userId,
      type: NotificationType.CLUB_ANNOUNCEMENT,
      title: `Announcement in ${clubName}`,
      body: payloadContent.substring(0, 100) + (payloadContent.length > 100 ? '...' : ''),
      metadata: JSON.stringify({ club_id: clubId, post_id: postId }),
    }));

    const chunkSize = 1000;
    for (let i = 0; i < notifications.length; i += chunkSize) {
      const chunk = notifications.slice(i, i + chunkSize);
      await db('notifications').insert(chunk);
    }
  } catch (err) {
    console.error('Failed to dispatch club announcement notifications', err);
  }
};
