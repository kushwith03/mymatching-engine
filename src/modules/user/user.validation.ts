import { z } from 'zod';

export const updateMeSchema = z
  .object({
    display_name: z.string().min(3).max(50).optional(),
    username: z
      .string()
      .regex(/^[a-z0-9._]{3,30}$/)
      .optional(),
    interests: z.array(z.string()).optional(),
    bio: z.string().max(1000).nullable().optional(),
    gender: z.string().optional(),
    city: z.string().optional(),
    profile_photo_url: z.string().url().nullable().optional(),
    languages: z.array(z.string()).optional(),
  });

export const updateUniversalProfileSchema = z.object({
  display_name: z.string().min(3).max(50).optional(),
  profile_photo_url: z.string().url().nullable().optional(),
  city: z.string().optional(),
  bio: z.string().max(1000).nullable().optional(),
  gender: z.string().optional(),
  interests: z.array(z.string()).optional(),
  languages: z.array(z.string()).optional(),
});

export const updateIntentsSchema = z.object({
  active_intents: z.array(z.string()).optional(),
  connection_preferences: z.record(z.string(), z.any()).optional(),
});

export const createReportSchema = z
  .object({
    reported_user_id: z.string().uuid(),
    activity_id: z.string().uuid().optional(),
    category: z.enum(['HARASSMENT', 'SPAM', 'SAFETY', 'NO_SHOW', 'OTHER']),
    reason: z.string().min(5).max(500),
  })
  .strict();

export const createBlockSchema = z
  .object({
    blocked_user_id: z.string().uuid(),
  })
  .strict();
