import { z } from 'zod';

export const joinActivitySchema = z
  .object({
    message: z.string().max(500).optional(),
  })
  .strict();
