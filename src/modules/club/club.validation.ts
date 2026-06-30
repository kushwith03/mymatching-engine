import { z } from 'zod';

export const createClubSchema = z.object({
  name: z.string().min(3).max(100),
  description: z.string().min(10).max(1000),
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
  city: z.string().min(2).max(100),
  is_private: z.boolean().optional().default(false),
  rules: z.string().max(2000).optional(),
  cover_image_url: z.string().url().max(255).optional().or(z.literal('')),
  logo_url: z.string().url().max(255).optional().or(z.literal('')),
});

export const updateClubSchema = createClubSchema.partial();

export const createClubFeedPostSchema = z.object({
  content: z.string().min(1).max(1000),
  image_url: z.string().url().max(255).optional().or(z.literal('')),
  is_announcement: z.boolean().optional().default(false),
});

export const listClubsQuerySchema = z.object({
  category: z.string().optional(),
  city: z.string().optional(),
  query: z.string().optional(),
  limit: z.string().regex(/^\d+$/).transform(Number).optional().default(20),
  offset: z.string().regex(/^\d+$/).transform(Number).optional().default(0),
});

export const feedPaginationSchema = z.object({
  limit: z.string().regex(/^\d+$/).transform(Number).optional().default(20),
  offset: z.string().regex(/^\d+$/).transform(Number).optional().default(0),
});
