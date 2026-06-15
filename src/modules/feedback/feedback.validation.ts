import { z } from 'zod';
import { FeedbackCategory } from './feedback.types.js';

export const createFeedbackSchema = z.object({
  category: z.nativeEnum(FeedbackCategory, {
    error: 'Invalid feedback category',
  }),
  message: z
    .string()
    .min(10, 'Message must be at least 10 characters')
    .max(2000, 'Message cannot exceed 2000 characters'),
  context: z.object({
    pageUrl: z.string().url('Invalid page URL'),
    userAgent: z.string(),
    appVersion: z.string(),
  }),
});
