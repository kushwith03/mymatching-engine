import { z } from 'zod';

export const updateMeSchema = z
  .object({
    display_name: z.string().min(3).max(50).optional(),
    username: z
      .string()
      .regex(/^[a-z0-9._]{3,30}$/)
      .optional(),
    interests: z.array(z.string()).optional(),
  })
  .strict(); // strict() prevents extra fields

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
