import { z } from 'zod';

export const postReviewSchema = z
  .object({
    revieweeId: z.string().uuid(),
    rating: z.number().min(1).max(5),
    comment: z.string().max(1000).optional(),
  })
  .strict();
