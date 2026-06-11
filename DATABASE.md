# DATABASE SCHEMA & ARCHITECTURE

## Strategy
* **Primary DB:** PostgreSQL 16.
* **Extensions:** PostGIS (for geospatial queries).
* **Naming Convention:** snake_case.
* **Soft Deletes:** All major entities must include a `deleted_at` timestamp. Hard deletes are forbidden to preserve historical trust metrics and auditability.

## Core Entities (MVP)

### 1. Users
* `id` (UUID, PK)
* `phone_number` (String, Nullable, Unique) - Required for Tier 1.
* `primary_email` (String, Nullable, Unique) - Collected via Google OAuth.
* `full_name`, `bio`, `gender`, `dob`, `profile_photo_url`
* `completed_activities_count` (Int) - Determines if user is "New" (< 3)
* `reliability_score` (Decimal, Nullable) - Computed only after 3 completed activities.
* `host_rating`, `participant_rating` (Decimal, Nullable)
* `no_show_count`, `late_cancel_count` (Int)
* `created_at`, `updated_at`, `deleted_at` (Nullable)

### 2. User_Identities
* `id` (UUID, PK)
* `user_id` (FK to users, CASCADE)
* `provider` (Enum: GOOGLE, APPLE, OTP)
* `provider_id` (String) - Google `sub` or Phone Number.
* `provider_email` (String, Nullable)
* `created_at`

### 3. Activities
* `id` (UUID, PK)
* `host_id` (FK to users)
* `title` (String)
* `description` (Text)
* `category` (Enum: INDOOR, OUTDOOR, TRAVEL)
* `venue_name` (String)
* `location_point` (GEOGRAPHY(Point, 4326))
* `start_time` (Timestamp)
* `end_time` (Timestamp)
* `max_participants` (Int)
* `approved_count` (Int)
* `waitlist_count` (Int)
* `status` (Enum: DRAFT, OPEN, FULL, ONGOING, COMPLETED, CANCELLED)
* `created_at`, `updated_at`, `deleted_at` (Nullable)

### 3. Activity_Participants (Matching Table)
* `id` (UUID, PK)
* `activity_id` (FK)
* `user_id` (FK)
* `status` (Enum: PENDING, APPROVED, REJECTED, LEFT, WAITLISTED, CHECKED_IN, NO_SHOW, CANCELLED_LATE)
* `waitlist_position` (Int, Nullable) - Ordered sequence for queue promotion
* `joined_at`, `checked_in_at`
* `created_at`, `updated_at`, `deleted_at` (Nullable)

### 4. Chat_Messages
* `id`, `activity_id`, `sender_id`, `content`, `created_at`, `deleted_at`

### 5. Reviews
* `id`, `activity_id`, `reviewer_id`, `reviewee_id`
* `role` (Enum: AS_HOST, AS_PARTICIPANT)
* `rating` (SmallInt 1-5), `comment`
* `created_at`, `updated_at`, `deleted_at`

## Trust & Safety Entities (MVP)

### 6. Reports
* `id` (UUID, PK)
* `reporter_id` (FK)
* `reported_id` (FK)
* `activity_id` (FK, Nullable)
* `reason` (Enum: HARASSMENT, SPAM, NO_SHOW_FRAUD, INAPPROPRIATE_CONTENT, OTHER)
* `description` (Text)
* `status` (Enum: PENDING, REVIEWED, RESOLVED, DISMISSED)
* `created_at`, `updated_at`

### 7. Blocks
* `id` (UUID, PK)
* `blocker_id` (FK)
* `blocked_id` (FK)
* `reason` (Text, Nullable)
* `created_at`

### 8. Moderation_Actions
* `id` (UUID, PK)
* `user_id` (FK)
* `action_type` (Enum: WARNING, TEMPORARY_BAN, PERMANENT_BAN, RS_RESET)
* `reason` (Text)
* `expires_at` (Timestamp, Nullable)
* `created_at`

## Phase 2 Entities (Prepared)
### 9. Communities
* `id`, `name`, `description`, `creator_id`, `is_private`
* `created_at`, `updated_at`, `deleted_at`
### 10. Community_Members
* `community_id`, `user_id`, `role` (ADMIN, MEMBER)

## Indexing Strategy
1. **GIST Index** on `activities.location_point` for spatial queries.
2. **B-Tree Index** on `activities.start_time`.
3. **Compound Index** on `activity_participants(activity_id, status)` for fast participant retrieval.
4. **Compound Index** on `activity_participants(user_id, status)` to speed up "My Activities" dashboard loads.
5. **Partial Index** on `activity_participants(activity_id, waitlist_position)` WHERE `status = 'WAITLISTED'` for rapid queue promotion.
6. **B-Tree Index** on `reports(reported_id)` for quick moderation queue sorting.
