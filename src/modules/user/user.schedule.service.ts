import * as scheduleRepository from './user.schedule.repository.js';

export const getMyScheduleCounts = async (userId: string) => {
  return await scheduleRepository.getCounts(userId);
};

export const getMyHosting = async (userId: string, limit = 20, cursor?: string) => {
  const activities = await scheduleRepository.getHosting(userId, limit, cursor);
  let nextCursor = null;
  if (activities.length === limit) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    nextCursor = (activities[activities.length - 1] as any).start_time.toISOString();
  }
  return { activities, nextCursor };
};

export const getMyUpcoming = async (userId: string, limit = 20, cursor?: string) => {
  const activities = await scheduleRepository.getUpcoming(userId, limit, cursor);
  let nextCursor = null;
  if (activities.length === limit) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    nextCursor = (activities[activities.length - 1] as any).start_time.toISOString();
  }
  return { activities, nextCursor };
};

export const getMyPending = async (userId: string, limit = 20, cursor?: string) => {
  const activities = await scheduleRepository.getPending(userId, limit, cursor);
  let nextCursor = null;
  if (activities.length === limit) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    nextCursor = (activities[activities.length - 1] as any).created_at.toISOString();
  }
  return { activities, nextCursor };
};

export const getMyPast = async (userId: string, limit = 20, cursor?: string) => {
  const activities = await scheduleRepository.getPast(userId, limit, cursor);
  let nextCursor = null;
  if (activities.length === limit) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    nextCursor = (activities[activities.length - 1] as any).start_time.toISOString();
  }
  return { activities, nextCursor };
};
