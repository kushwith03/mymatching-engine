import { z } from 'zod';

export const createGroupSchema = z.object({
  name: z.string().min(3).max(100),
  description: z.string().max(1000).optional(),
  avatar_url: z.string().url().max(255).optional().or(z.literal('')),
  is_private: z.boolean().optional(),
});

export const updateGroupSchema = z.object({
  name: z.string().min(3).max(100).optional(),
  description: z.string().max(1000).optional(),
  avatar_url: z.string().url().max(255).optional().or(z.literal('')),
  is_private: z.boolean().optional(),
});

export const groupRoleSchema = z.object({
  role: z.enum(['OWNER', 'ADMIN', 'MEMBER']),
});
