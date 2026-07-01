import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth.js';
import db from '../../database/knex.js';

export const createRecap = async (req: AuthRequest, res: Response) => {
  try {
    const activityId = req.params.id;
    const currentUserId = req.user!.id;
    const { caption, image_url } = req.body;

    const activity = await db('activities').where({ id: activityId }).first();
    if (!activity) return res.status(404).json({ error: 'Activity not found' });

    if (activity.host_id !== currentUserId) {
      return res.status(403).json({ error: 'Only the host can post a recap' });
    }

    if (activity.status !== 'COMPLETED') {
      return res.status(400).json({ error: 'Activity must be completed to post a recap' });
    }

    const [recap] = await db('activity_recaps')
      .insert({
        activity_id: activityId,
        host_id: currentUserId,
        caption,
        image_url,
      })
      .returning('*');

    res.status(201).json({ recap });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getRecap = async (req: AuthRequest, res: Response) => {
  try {
    const activityId = req.params.id;

    const recap = await db('activity_recaps').where({ activity_id: activityId }).first();
    if (!recap) return res.status(404).json({ error: 'Recap not found' });

    // Fetch reactions
    const reactions = await db('recap_reactions')
      .join('users', 'recap_reactions.user_id', 'users.id')
      .where({ recap_id: recap.id })
      .select('users.id', 'users.display_name', 'users.profile_photo_url');

    res.json({ recap: { ...recap, reactions } });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const toggleReaction = async (req: AuthRequest, res: Response) => {
  try {
    const recapId = req.params.recapId;
    const currentUserId = req.user!.id;

    const recap = await db('activity_recaps').where({ id: recapId }).first();
    if (!recap) return res.status(404).json({ error: 'Recap not found' });

    // Ensure user was an approved participant or the host
    const isHost = recap.host_id === currentUserId;
    const participation = await db('activity_participants')
      .where({ activity_id: recap.activity_id, user_id: currentUserId, status: 'APPROVED' })
      .first();

    if (!isHost && !participation) {
      return res.status(403).json({ error: 'Only approved participants can react' });
    }

    const existing = await db('recap_reactions')
      .where({ recap_id: recapId, user_id: currentUserId })
      .first();

    if (existing) {
      await db('recap_reactions').where({ id: existing.id }).del();
      res.json({ success: true, action: 'removed' });
    } else {
      await db('recap_reactions').insert({ recap_id: recapId, user_id: currentUserId });
      res.json({ success: true, action: 'added' });
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
