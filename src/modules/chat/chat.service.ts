import db from '../../database/knex.js';
import * as scheduleService from '../user/user.schedule.service.js';
import { listDms } from './dm.service.js';
import * as messageRepository from '../activity/message.repository.js';

export const getUnifiedInbox = async (userId: string) => {
  // Fetch DMs (already sorted by latest_message in listDms)
  const dms = await listDms(userId);

  // Fetch Activities
  const [hosting, upcoming] = await Promise.all([
    scheduleService.getMyHosting(userId, 50),
    scheduleService.getMyUpcoming(userId, 50),
  ]);

  const allChats: any[] = [];

  // Add DMs to the unified list
  for (const dm of dms) {
    allChats.push({
      id: dm.room_id,
      is_dm: true,
      title: dm.other_user.display_name,
      other_user: dm.other_user,
      latest_message: dm.latest_message,
      start_time: dm.latest_message ? dm.latest_message.created_at : new Date(0).toISOString(),
      category: 'DM'
    });
  }

  // Combine and deduplicate activities
  const allActivities = [...hosting.activities, ...upcoming.activities];
  const uniqueActivities = Array.from(new Map(allActivities.map((a: any) => [a.id, a])).values());

  for (const act of uniqueActivities) {
    const actAny = act as any;
    // Find room for activity
    const room = await messageRepository.getRoomByReference('ACTIVITY', actAny.id);
    let latest_message = null;
    let room_id = null;
    
    if (room) {
      room_id = room.id;
      latest_message = await db('chat_messages')
        .where({ room_id: room.id })
        .orderBy('created_at', 'desc')
        .first();
    }

    allChats.push({
      id: actAny.id,
      room_id: room_id,
      is_dm: false,
      title: actAny.title,
      category: actAny.sport_category,
      host_id: actAny.host_id,
      current_user_id: userId,
      latest_message: latest_message,
      start_time: actAny.start_time,
      approved_count: actAny.approved_count || 0
    });
  }

  // Sort unified list by latest message or start time
  return allChats.sort((a, b) => {
    const timeA = a.latest_message ? new Date(a.latest_message.created_at).getTime() : new Date(a.start_time).getTime();
    const timeB = b.latest_message ? new Date(b.latest_message.created_at).getTime() : new Date(b.start_time).getTime();
    return timeB - timeA;
  });
};
