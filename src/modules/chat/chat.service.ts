import db from '../../database/knex.js';
import * as scheduleService from '../user/user.schedule.service.js';
import { listDms } from './dm.service.js';
import * as messageRepository from '../activity/message.repository.js';
import { Activity } from '../activity/activity.types.js';
import { listDatingChats } from '../dating/datingChat.service.js';

export interface UnifiedChat {
  id: string;
  room_id: string | null;
  is_dm: boolean;
  type?: 'DM' | 'ACTIVITY' | 'DATING';
  title: string;
  category: string;
  other_user?: {
    id?: string;
    username?: string;
    display_name?: string;
    profile_photo_url?: string | null;
    reliability_score?: number;
    identity_tier?: string;
    [key: string]: unknown;
  };
  latest_message: {
    id?: string;
    content?: string;
    created_at?: string | Date;
    user_id?: string;
    [key: string]: unknown;
  } | null;
  start_time: string;
  host_id?: string;
  current_user_id?: string;
  approved_count?: number;
  unread_count?: number;
  match_id?: string;
  match_status?: string;
}

export const getUnifiedInbox = async (userId: string): Promise<UnifiedChat[]> => {
  // Fetch Activities, DMs, and Dating Chats in parallel
  const [dms, hosting, upcoming, datingChats] = await Promise.all([
    listDms(userId),
    scheduleService.getMyHosting(userId, 50),
    scheduleService.getMyUpcoming(userId, 50),
    listDatingChats(userId),
  ]);

  const allChats: UnifiedChat[] = [];

  // Add DMs to the unified list
  for (const dm of dms) {
    allChats.push({
      id: dm.room_id,
      room_id: dm.room_id,
      is_dm: true,
      type: 'DM',
      title: dm.other_user.display_name,
      other_user: dm.other_user,
      latest_message: dm.latest_message,
      start_time: dm.latest_message ? dm.latest_message.created_at : new Date(0).toISOString(),
      category: 'DM',
    });
  }

  // Add Dating Chats to the unified list
  for (const dc of datingChats) {
    allChats.push({
      id: dc.room_id,
      room_id: dc.room_id,
      is_dm: true,
      type: 'DATING',
      title: dc.partner?.display_name || dc.partner?.username || 'Dating Match',
      other_user: dc.partner,
      latest_message: dc.latest_message,
      start_time: dc.latest_message
        ? (dc.latest_message.created_at instanceof Date
            ? dc.latest_message.created_at.toISOString()
            : dc.latest_message.created_at)
        : new Date(0).toISOString(),
      category: 'DATING',
      unread_count: dc.unread_count,
      match_id: dc.match_id,
      match_status: dc.match_status,
    });
  }

  // Combine and deduplicate activities
  const allActivities = [...hosting.activities, ...upcoming.activities];
  const uniqueActivities = Array.from(
    new Map(allActivities.map((a: Activity) => [a.id, a])).values(),
  );

  const activityIds = uniqueActivities.map((act: Activity) => act.id);

  let rooms: { id: string; reference_id: string }[] = [];
  if (activityIds.length > 0) {
    rooms = await db('chat_rooms').where({ type: 'ACTIVITY' }).whereIn('reference_id', activityIds);
  }

  const roomMap = new Map(rooms.map((r) => [r.reference_id, r]));
  const roomIds = rooms.map((r) => r.id);

  let latestMessagesMap = new Map();
  if (roomIds.length > 0) {
    const latestMessages = await db('chat_messages')
      .whereIn('room_id', roomIds)
      .distinctOn('room_id')
      .orderBy('room_id')
      .orderBy('created_at', 'desc');
    latestMessagesMap = new Map(latestMessages.map((m) => [m.room_id, m]));
  }

  for (const act of uniqueActivities) {
    const room = roomMap.get(act.id);
    let latest_message = null;
    let room_id = null;

    if (room) {
      room_id = room.id;
      latest_message = latestMessagesMap.get(room.id) || null;
    }

    allChats.push({
      id: act.id,
      room_id: room_id,
      is_dm: false,
      type: 'ACTIVITY',
      title: act.title,
      category: act.category,
      host_id: act.host_id,
      current_user_id: userId,
      latest_message: latest_message,
      start_time: (act.start_time instanceof Date
        ? act.start_time.toISOString()
        : act.start_time) as string,
      approved_count: act.approved_count || 0,
    });
  }

  // Sort unified list by latest message or start time
  return allChats.sort((a, b) => {
    const timeA = a.latest_message?.created_at
      ? new Date(a.latest_message.created_at).getTime()
      : new Date(a.start_time).getTime();
    const timeB = b.latest_message?.created_at
      ? new Date(b.latest_message.created_at).getTime()
      : new Date(b.start_time).getTime();
    return timeB - timeA;
  });
};
