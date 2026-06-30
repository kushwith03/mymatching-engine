import db from '../../database/knex.js';
import { AttendanceOutcome, TrustEventType, TRUST_CONFIG, RestrictionType } from './trust.types.js';
import * as trustService from './trust.service.js';
import * as restrictionService from './trust.restriction.service.js';
import { GamificationService } from '../gamification/gamification.service.js';

const gamificationService = new GamificationService();

export const processActivityOutcomes = async (activityId: string) => {
  return await db.transaction(async (trx) => {
    const activity = await trx('activities').where({ id: activityId }).first();
    if (!activity) {
      // Activity was deleted before worker could process it (e.g. during test teardown)
      return;
    }

    // Only process if completed
    if (activity.status !== 'COMPLETED') return;

    // Get all approved participants
    const participants = await trx('activity_participants').where({
      activity_id: activityId,
      status: 'APPROVED',
    });

    for (const p of participants) {
      // Idempotency check: Skip if outcome already recorded
      const existingOutcome = await trx('attendance_outcomes')
        .where({ activity_id: activityId, user_id: p.user_id })
        .first();

      if (existingOutcome) continue;

      // Check for attendance record
      const attendance = await trx('attendance')
        .where({ activity_id: activityId, user_id: p.user_id })
        .first();

      const isPresent =
        attendance &&
        (attendance.status === 'CHECKED_IN' || attendance.status === 'HOST_CONFIRMED');

      let outcome: AttendanceOutcome;
      let pointsDelta = 0;
      let eventType: TrustEventType | null = null;

      if (isPresent) {
        outcome = AttendanceOutcome.ATTENDED;
        pointsDelta = TRUST_CONFIG.POINTS[TrustEventType.ACTIVITY_COMPLETED];
        eventType = TrustEventType.ACTIVITY_COMPLETED;
      } else {
        outcome = AttendanceOutcome.NO_SHOW;
        pointsDelta = TRUST_CONFIG.POINTS[TrustEventType.NO_SHOW];
        eventType = TrustEventType.NO_SHOW;

        // Create 24h restriction for no-show
        await restrictionService.createRestriction({
          user_id: p.user_id,
          type: RestrictionType.NO_SHOW_BAN,
          durationHours: TRUST_CONFIG.NO_SHOW_BAN_DURATION_HOURS,
          reason: `No-show for activity: ${activity.title}`,
          trx,
        });

        await trx('users').where({ id: p.user_id }).increment('no_show_count', 1);
      }

      // Record outcome
      await trx('attendance_outcomes').insert({
        activity_id: activityId,
        user_id: p.user_id,
        outcome,
      });

      // Log trust event
      if (eventType) {
        await trustService.logTrustEvent({
          user_id: p.user_id,
          event_type: eventType,
          points_delta: pointsDelta,
          reason: `Outcome: ${outcome} for activity: ${activity.title}`,
          metadata: { activity_id: activityId },
          trx,
        });
      }

      if (isPresent) {
        await trx('users').where({ id: p.user_id }).increment('completed_activities_count', 1);

        // Gamification
        try {
          await gamificationService.recordActivityAttendance(p.user_id);
          await gamificationService.awardXP(p.user_id, 'ATTEND_ACTIVITY');
        } catch (e) {
          console.error('Failed to update gamification for participant:', e);
        }
      }
    }

    // Process Host bonus (Idempotency check: Skip if host already processed)
    const hostOutcome = await trx('attendance_outcomes')
      .where({
        activity_id: activityId,
        user_id: activity.host_id,
      })
      .first();

    if (!hostOutcome) {
      const hostAttendance = await trx('attendance')
        .where({ activity_id: activityId, user_id: activity.host_id })
        .first();

      const hostIsPresent =
        hostAttendance &&
        (hostAttendance.status === 'CHECKED_IN' || hostAttendance.status === 'HOST_CONFIRMED');

      if (hostIsPresent) {
        await trustService.logTrustEvent({
          user_id: activity.host_id,
          event_type: TrustEventType.HOSTED_ACTIVITY_COMPLETED,
          points_delta: TRUST_CONFIG.POINTS[TrustEventType.HOSTED_ACTIVITY_COMPLETED],
          reason: `Successfully hosted: ${activity.title}`,
          metadata: { activity_id: activityId },
          trx,
        });

        await trx('users')
          .where({ id: activity.host_id })
          .increment('completed_activities_count', 1);

        // Record dummy outcome for host to prevent re-processing
        await trx('attendance_outcomes').insert({
          activity_id: activityId,
          user_id: activity.host_id,
          outcome: AttendanceOutcome.ATTENDED,
        });

        // Gamification for host
        try {
          await gamificationService.recordActivityAttendance(activity.host_id);
          await gamificationService.awardXP(activity.host_id, 'HOST_ACTIVITY');
        } catch (e) {
          console.error('Failed to update gamification for host:', e);
        }
      } else {
        // Host didn't show up! Apply penalties.
        await restrictionService.createRestriction({
          user_id: activity.host_id,
          type: RestrictionType.NO_SHOW_BAN,
          durationHours: TRUST_CONFIG.NO_SHOW_BAN_DURATION_HOURS,
          reason: `Host no-show for activity: ${activity.title}`,
          trx,
        });

        await trx('users').where({ id: activity.host_id }).increment('no_show_count', 1);

        await trx('attendance_outcomes').insert({
          activity_id: activityId,
          user_id: activity.host_id,
          outcome: AttendanceOutcome.NO_SHOW,
        });

        await trustService.logTrustEvent({
          user_id: activity.host_id,
          event_type: TrustEventType.NO_SHOW,
          points_delta: TRUST_CONFIG.POINTS[TrustEventType.NO_SHOW],
          reason: `Outcome: NO_SHOW for hosted activity: ${activity.title}`,
          metadata: { activity_id: activityId },
          trx,
        });
      }
    }
  });
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const handleHostGhosting = async (hostId: string, activityId: string, trx: any) => {
  const pointsDelta = TRUST_CONFIG.POINTS[TrustEventType.HOST_GHOSTED];

  await trustService.logTrustEvent({
    user_id: hostId,
    event_type: TrustEventType.HOST_GHOSTED,
    points_delta: pointsDelta,
    reason: `Failed to respond to join request in time`,
    metadata: { activity_id: activityId },
    trx,
  });
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const handleCancellation = async (activityId: string, userId: string, trx: any) => {
  const activity = await trx('activities').where({ id: activityId }).first();
  if (!activity) return;

  const now = new Date();
  const startTime = new Date(activity.start_time);
  const diffHours = (startTime.getTime() - now.getTime()) / (1000 * 60 * 60);

  let outcome: AttendanceOutcome;
  let pointsDelta = 0;
  let eventType: TrustEventType | null = null;

  if (diffHours >= TRUST_CONFIG.CANCELLATION_THRESHOLD_HOURS) {
    outcome = AttendanceOutcome.CANCELLED_EARLY;
  } else {
    outcome = AttendanceOutcome.CANCELLED_LATE;
    pointsDelta = TRUST_CONFIG.POINTS[TrustEventType.LATE_CANCELLATION];
    eventType = TrustEventType.LATE_CANCELLATION;
    await trx('users').where({ id: userId }).increment('late_cancel_count', 1);
  }

  await trx('attendance_outcomes').insert({
    activity_id: activityId,
    user_id: userId,
    outcome,
  });

  if (eventType) {
    await trustService.logTrustEvent({
      user_id: userId,
      event_type: eventType,
      points_delta: pointsDelta,
      reason: `Late cancellation for: ${activity.title}`,
      metadata: { activity_id: activityId },
      trx,
    });
  }
};
