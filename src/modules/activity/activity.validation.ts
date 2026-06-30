import { z } from 'zod';

export const createActivitySchema = z
  .object({
    title: z.string().min(5).max(100),
    description: z.string().max(2000).optional(),
    category: z.enum([
      'SPORTS',
      'SOCIAL',
      'PARTY',
      'ENTERTAINMENT',
      'TRAVEL',
      'LIFESTYLE',
      'INDOOR',
      'OUTDOOR',
    ]),
    sub_category: z.string().max(50).optional().nullable(),
    venue_name: z.string().min(3).max(100),
    venue_locality: z.string().min(3).max(100).optional(),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    start_time: z
      .string()
      .datetime()
      .transform((val) => new Date(val)),
    end_time: z
      .string()
      .datetime()
      .transform((val) => new Date(val)),
    max_participants: z.number().int().min(1).max(100),
    min_reliability_score: z.number().min(0).max(5).optional(),
    require_identity_tier: z.number().int().min(0).max(2).optional(),
    group_id: z.string().uuid().optional().nullable(),
    club_id: z.string().uuid().optional().nullable(),
    min_trust_score: z.number().int().min(0).max(100).optional(),
    recurrence_pattern: z.enum(['WEEKLY', 'MONTHLY']).optional().nullable(),
    is_beginner_friendly: z.boolean().optional(),
  })
  .strict()
  .refine((data) => data.start_time > new Date(), {
    message: 'Start time must be in the future',
    path: ['start_time'],
  })
  .refine((data) => data.end_time > data.start_time, {
    message: 'End time must be after start time',
    path: ['end_time'],
  });

export const updateActivitySchema = z
  .object({
    title: z.string().min(5).max(100).optional(),
    description: z.string().max(2000).optional(),
    category: z
      .enum([
        'SPORTS',
        'SOCIAL',
        'PARTY',
        'ENTERTAINMENT',
        'TRAVEL',
        'LIFESTYLE',
        'INDOOR',
        'OUTDOOR',
      ])
      .optional(),
    sub_category: z.string().max(50).optional().nullable(),
    venue_name: z.string().min(3).max(100).optional(),
    venue_locality: z.string().min(3).max(100).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    start_time: z
      .string()
      .datetime()
      .transform((val) => new Date(val))
      .optional(),
    end_time: z
      .string()
      .datetime()
      .transform((val) => new Date(val))
      .optional(),
    max_participants: z.number().int().min(1).max(100).optional(),
    min_reliability_score: z.number().min(0).max(5).optional(),
    require_identity_tier: z.number().int().min(0).max(2).optional(),
    group_id: z.string().uuid().optional().nullable(),
    club_id: z.string().uuid().optional().nullable(),
    min_trust_score: z.number().int().min(0).max(100).optional(),
    recurrence_pattern: z.enum(['WEEKLY', 'MONTHLY']).optional().nullable(),
    is_beginner_friendly: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) => {
      if (data.start_time) {
        return data.start_time > new Date();
      }
      return true;
    },
    { message: 'Start time must be in the future', path: ['start_time'] },
  )
  .refine(
    (data) => {
      if (data.start_time && data.end_time) {
        return data.end_time > data.start_time;
      }
      return true;
    },
    { message: 'End time must be after start time', path: ['end_time'] },
  );

export const transitionStatusSchema = z
  .object({
    status: z.enum(['OPEN', 'FULL', 'ONGOING', 'COMPLETED', 'CANCELLED']),
  })
  .strict();

export const toggleUrgencySchema = z
  .object({
    is_urgent: z.boolean(),
  })
  .strict();

export const postMessageSchema = z
  .object({
    content: z.string().min(3).max(500),
    reply_to_id: z.string().uuid().optional().nullable(),
  })
  .strict();
