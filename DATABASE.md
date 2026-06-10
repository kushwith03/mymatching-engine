# DATABASE SCHEMA & ARCHITECTURE

## Strategy
* **Primary DB:** PostgreSQL 16.
* **Extensions:** PostGIS (for geospatial queries).
* **Naming Convention:** snake_case.

## Core Entities (MVP)

### 1. Users
* `id` (UUID, PK)
* `phone_number` (Unique)
* `full_name`, `bio`, `gender`, `dob`, `profile_photo_url`
* `reliability_score` (Decimal) - Aggregate score
* `host_rating` (Decimal) - Specific to organizing
* `participant_rating` (Decimal) - Specific to joining
* `no_show_count` (Int) - Triggers automated bans
* `late_cancel_count` (Int)
* `created_at` / `updated_at`

### 2. Activities
* `id` (UUID, PK)
* `creator_id` (FK)
* `category` (Enum: INDOOR, OUTDOOR, TRAVEL)
* `title`, `description`, `location_name`
* `location_point` (GEOGRAPHY(Point, 4326))
* `scheduled_at` (Timestamp)
* `max_participants` (Int)
* `status` (Enum: OPEN, FULL, COMPLETED, CANCELLED)
* `cost_amount` (Decimal) - Prep for Phase 3 Payments
* `currency` (String) - Prep for Phase 3 Payments
* `parent_activity_id` (FK, Nullable) - Prep for Phase 2 Recurring
* `recurrence_rule` (String, Nullable) - Prep for Phase 2 Recurring

### 3. Activity_Participants (Matching Table)
* `id` (UUID, PK)
* `activity_id` (FK)
* `user_id` (FK)
* `status` (Enum: PENDING, APPROVED, REJECTED, LEFT, WAITLISTED, CHECKED_IN, NO_SHOW)
* `joined_at`, `checked_in_at`

### 4. Chat_Messages
* `id`, `activity_id`, `sender_id`, `content`, `created_at`

### 5. Reviews
* `id`, `activity_id`, `reviewer_id`, `reviewee_id`
* `role` (Enum: AS_HOST, AS_PARTICIPANT)
* `rating` (SmallInt 1-5), `comment`

## Phase 2 Entities (Prepared)
### 6. Communities
* `id`, `name`, `description`, `creator_id`, `is_private`
### 7. Community_Members
* `community_id`, `user_id`, `role` (ADMIN, MEMBER)

## Indexing Strategy
1. **GIST Index** on `activities.location_point`.
2. **B-Tree Index** on `activities.scheduled_at`.
3. **Compound Index** on `activity_participants(activity_id, status)`.
