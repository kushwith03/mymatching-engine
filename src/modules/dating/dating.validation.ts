import { z } from 'zod';

const datingGenderEnum = z.enum(['MALE', 'FEMALE', 'NON_BINARY', 'OTHER']);

export const createDatingProfileSchema = z
  .object({
    user_id: z.string().uuid(),
    bio: z.string().max(500).optional(),
    gender: datingGenderEnum,
    interested_in: z.array(datingGenderEnum).min(1, 'Must select at least one gender interest'),
    min_age_preference: z.number().int().min(18).max(99).default(18),
    max_age_preference: z.number().int().min(18).max(99).default(99),
    max_distance_km: z.number().int().min(1).max(100).default(25),
    is_mystery_opt_in: z.boolean().default(false),
    min_required_rs: z.number().min(0).max(5).default(4.0),
    community_guidelines_accepted: z.boolean().refine((val) => val === true, {
      message: 'You must accept the Dating Community Guidelines to join',
    }),
    age_confirmed: z.boolean().refine((val) => val === true, {
      message: 'Age confirmation (18+) is required to join the Dating Module',
    }),
  })
  .strict();

export const updateDatingProfileSchema = z
  .object({
    bio: z.string().max(500).optional(),
    interested_in: z.array(datingGenderEnum).min(1).optional(),
    min_age_preference: z.number().int().min(18).max(99).optional(),
    max_age_preference: z.number().int().min(18).max(99).optional(),
    max_distance_km: z.number().int().min(1).max(100).optional(),
    is_mystery_opt_in: z.boolean().optional(),
    min_required_rs: z.number().min(0).max(5).optional(),
  })
  .strict();

export const createMatchRequestSchema = z
  .object({
    receiver_id: z.string().uuid('Invalid receiver UUID'),
    is_mystery: z.boolean().default(false),
    scheduled_at: z.string().datetime().optional(),
    venue_name: z.string().max(100).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
  })
  .strict();

export const respondMatchRequestSchema = z
  .object({
    status: z.enum(['ACCEPTED', 'REJECTED']),
  })
  .strict();

export const gpsCheckInSchema = z
  .object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  })
  .strict();

export const candidateDiscoverySchema = z
  .object({
    user_id: z.string().uuid(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    limit: z.number().int().min(1).max(100).default(20),
    offset: z.number().int().min(0).default(0),
  })
  .strict();

export const postChatMessageSchema = z
  .object({
    content: z.string().min(1, 'Message content cannot be empty').max(1000),
    message_type: z.enum(['text', 'image']).default('text'),
    attachment_url: z.string().url().optional(),
  })
  .strict();

export const getChatMessagesQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(20),
    before: z.string().datetime().optional(),
  })
  .strict();

export const challengeCategoryEnum = z.enum([
  'COFFEE',
  'LUNCH',
  'DINNER',
  'MOVIE',
  'WALK',
  'STUDY',
  'GAMING',
  'MUSEUM',
  'CAFE_WORK',
  'RANDOM',
]);

export const initiateMysteryChallengeSchema = z
  .object({
    category: challengeCategoryEnum.default('RANDOM'),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    min_age_preference: z.number().int().min(18).max(100).optional(),
    max_age_preference: z.number().int().min(18).max(100).optional(),
    max_distance_km: z.number().min(1).max(500).optional(),
    min_required_rs: z.number().min(0).max(5).optional(),
  })
  .strict();

export const respondMysteryChallengeSchema = z
  .object({
    action: z.enum(['ACCEPT', 'DECLINE']),
  })
  .strict();

export const setMeetingPointSchema = z
  .object({
    venue_name: z.string().min(1, 'Venue name is required').max(150),
    venue_lat: z.number().min(-90).max(90),
    venue_lng: z.number().min(-180).max(180),
    scheduled_at: z.string().datetime().optional(),
  })
  .strict();

export const mysteryGpsCheckInSchema = z
  .object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  })
  .strict();

export const addEmergencyContactSchema = z
  .object({
    name: z.string().min(1, 'Name is required').max(100),
    phone: z.string().min(5, 'Phone is required').max(25),
    relationship: z.string().min(1, 'Relationship is required').max(50),
  })
  .strict();

export const triggerSosSchema = z
  .object({
    challenge_id: z.string().uuid().optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    reason: z.string().max(500).optional(),
  })
  .strict();

export const submitChallengeRatingSchema = z
  .object({
    ratee_id: z.string().uuid(),
    safety_rating: z.number().int().min(1).max(5),
    trust_rating: z.number().int().min(1).max(5),
    comments: z.string().max(1000).optional(),
  })
  .strict();

export const cancelChallengeSchema = z
  .object({
    reason: z.string().min(1, 'Cancellation reason is required').max(500),
  })
  .strict();

export const swipeSchema = z.object({
  target_user_id: z.string().uuid(),
  action: z.enum(['LIKE', 'PASS', 'SUPER_LIKE']),
});

