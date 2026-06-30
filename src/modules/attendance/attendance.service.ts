import db from '../../database/knex.js';
import {
  Attendance,
  AttendanceStatus,
  CheckInMethod,
  ATTENDANCE_CONFIG,
} from './attendance.types.js';
import * as activityService from '../activity/activity.service.js';
import * as participationService from '../participation/participation.service.js';

export const getByActivityAndUser = async (
  activityId: string,
  userId: string,
): Promise<Attendance | null> => {
  const record = await db('attendance').where({ activity_id: activityId, user_id: userId }).first();
  return record || null;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const getByActivity = async (activityId: string): Promise<any[]> => {
  return await db('attendance')
    .join('users', 'attendance.user_id', '=', 'users.id')
    .select('attendance.*', 'users.display_name', 'users.username', 'users.profile_photo_url')
    .where({ activity_id: activityId });
};

export const checkInGPS = async (
  activityId: string,
  userId: string,
  lat: number,
  lng: number,
): Promise<Attendance> => {
  const activity = await activityService.findById(activityId);
  if (!activity) throw new Error('Activity not found');

  const participation = await participationService.findByActivityAndUser(activityId, userId);
  if (!participation || participation.status !== 'APPROVED') {
    throw new Error('Only approved participants can check in');
  }

  // Calculate distance using PostGIS
  const distanceResult = await db.raw(
    `SELECT ST_Distance(
      location_point, 
      ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography
    ) as distance FROM activities WHERE id = ?`,
    [lng, lat, activityId],
  );

  const distance = parseFloat(distanceResult.rows[0].distance);
  const isWithinRange = distance <= ATTENDANCE_CONFIG.GPS_THRESHOLD_METERS;

  if (!isWithinRange) {
    throw new Error(
      `You are too far from the venue (${Math.round(distance)}m). You must be within ${ATTENDANCE_CONFIG.GPS_THRESHOLD_METERS}m.`,
    );
  }

  const [record] = await db('attendance')
    .insert({
      activity_id: activityId,
      user_id: userId,
      status: AttendanceStatus.CHECKED_IN,
      check_in_method: CheckInMethod.GPS,
      latitude: lat,
      longitude: lng,
      distance_from_venue: distance,
      verified_at: new Date(),
    })
    .onConflict(['activity_id', 'user_id'])
    .merge({
      status: AttendanceStatus.CHECKED_IN,
      check_in_method: CheckInMethod.GPS,
      latitude: lat,
      longitude: lng,
      distance_from_venue: distance,
      verified_at: new Date(),
      updated_at: new Date(),
    })
    .returning('*');

  return record;
};

export const hostConfirm = async (
  activityId: string,
  participationId: string,
  actorId: string,
  reason?: string,
): Promise<Attendance> => {
  const participation = await db('activity_participants')
    .where({ id: participationId, activity_id: activityId })
    .first();
  if (!participation) throw new Error('Participation record not found');

  const record = await db('attendance')
    .where({ activity_id: activityId, user_id: participation.user_id })
    .first();
  if (!record) throw new Error('Attendance record not found');

  const activity = await activityService.findById(activityId);
  if (!activity || activity.host_id !== actorId) {
    throw new Error('Only the host can confirm attendance');
  }

  const [updated] = await db('attendance')
    .where({ id: record.id })
    .update({
      status: AttendanceStatus.HOST_CONFIRMED,
      check_in_method: record.check_in_method || CheckInMethod.HOST_OVERRIDE,
      host_verified: true,
      host_override_reason: reason || null,
      verified_at: new Date(),
      updated_at: new Date(),
    })
    .returning('*');

  return updated;
};

export const checkInPIN = async (
  activityId: string,
  userId: string,
  pin: string,
): Promise<Attendance> => {
  const activity = await activityService.findById(activityId);
  if (!activity) throw new Error('Activity not found');

  if (activity.status === 'COMPLETED' || activity.status === 'CANCELLED') {
    throw new Error('Activity is no longer active for check-in');
  }

  const participation = await participationService.findByActivityAndUser(activityId, userId);
  if (!participation || participation.status !== 'APPROVED') {
    throw new Error('Only approved participants can check in');
  }

  if (!activity.check_in_pin || activity.check_in_pin !== pin) {
    throw new Error('Invalid check-in PIN');
  }

  const [record] = await db('attendance')
    .insert({
      activity_id: activityId,
      user_id: userId,
      status: AttendanceStatus.CHECKED_IN,
      check_in_method: CheckInMethod.HOST_OVERRIDE,
      host_verified: true,
      host_override_reason: 'PIN_VERIFIED',
      verified_at: new Date(),
    })
    .onConflict(['activity_id', 'user_id'])
    .merge({
      status: AttendanceStatus.CHECKED_IN,
      check_in_method: CheckInMethod.HOST_OVERRIDE,
      host_verified: true,
      host_override_reason: 'PIN_VERIFIED',
      verified_at: new Date(),
      updated_at: new Date(),
    })
    .returning('*');

  return record;
};

export const createInitialRecord = async (activityId: string, userId: string): Promise<void> => {
  await db('attendance')
    .insert({
      activity_id: activityId,
      user_id: userId,
      status: AttendanceStatus.PENDING,
    })
    .onConflict(['activity_id', 'user_id'])
    .ignore();
};
