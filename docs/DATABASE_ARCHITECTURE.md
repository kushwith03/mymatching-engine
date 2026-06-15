# Database Architecture

This document maps out the relational structure of the MyMatching application, highlighting how PostgreSQL and PostGIS power the Trust Engine and Geospatial Discovery.

## 1. Overview
- **Database:** PostgreSQL 16
- **Extensions:** PostGIS (for geospatial queries like `ST_DWithin` and `ST_Distance`).
- **ORM / Query Builder:** Knex.js. All schema changes are managed via Knex migration files.

---

## 2. Core Entities & Tables

### A. Identity & Trust
#### `users`
The core identity table.
- **Columns:** `id`, `name`, `username`, `phone`, `reliability_score` (0-1000), `identity_tier` (1-3).
- **Constraints:** `username` and `phone` are unique. Soft deletes are supported via `deleted_at`.

#### `user_identities` / `user_verifications`
Maps external identity providers (Google, Gov ID) to users to calculate Identity Tiers.
- **Columns:** `user_id`, `provider` (Enum), `provider_id`, `verified_at`.
- **Relationships:** `user_id` -> `users.id`.

#### `trust_history`
The immutable audit ledger of a user's reliability.
- **Columns:** `id`, `user_id`, `activity_id` (nullable), `event_type` (Enum: NO_SHOW, LATE_CANCEL, ATTENDED), `score_delta` (+5, -20), `created_at`.
- **Relationships:** `user_id` -> `users.id`.

---

### B. The Marketplace
#### `activities`
The central entity for all events.
- **Columns:** `id`, `host_id`, `title`, `description`, `start_time`, `end_time`, `location_point` (PostGIS Geometry), `min_reliability_score`, `require_identity_tier`, `is_urgent`, `urgent_at`.
- **Relationships:** `host_id` -> `users.id`.
- **Indexes:** 
  - GIST index on `location_point` for rapid geospatial clustering.
  - B-Tree index on `(is_urgent, start_time)` for prioritizing "Need Players Now" feeds.

#### `participations`
The mapping table linking users to activities.
- **Columns:** `activity_id`, `user_id`, `status` (Enum: PENDING, APPROVED, REJECTED, CANCELLED, WAITLISTED), `requested_at`.
- **Relationships:** Composite Primary Key `(activity_id, user_id)`.

#### `attendance`
Records of physical presence verified via GPS.
- **Columns:** `activity_id`, `user_id`, `check_in_time`, `gps_coordinates` (PostGIS), `is_host_override`.

---

### C. Communications (Generic Chat Schema)
Designed to support future expansion into Groups and DMs without schema migrations.

#### `chat_rooms`
- **Columns:** `id`, `type` (Enum: ACTIVITY, GROUP, DM), `reference_id` (UUID mapping to an activity or group ID).
- **Indexes:** `(type, reference_id)`.

#### `chat_members`
- **Columns:** `room_id`, `user_id`, `role`.
- **Relationships:** Composite Primary Key `(room_id, user_id)`.

#### `chat_messages`
- **Columns:** `id`, `room_id`, `user_id`, `content`, `created_at`.
- **Indexes:** `(room_id, created_at)` for paginated history fetching.

---

## 3. Future Scope

### Current Implementation
The schema is highly normalized and relies heavily on PostgreSQL constraints and PostGIS for heavy lifting. Location privacy is achieved via SQL HMAC-blurring on the `location_point`.

### Planned Improvements
- Addition of `last_read_at` on `chat_members` to calculate unread message counts efficiently.

### Future Vision
- **Financial Schema:** Tables for `payments`, `expenses`, and `escrow_holds` to support the Splitwise-style features and venue bookings.
- **Groups Schema:** `groups` and `group_memberships` tables to support persistent communities.

### Long-Term Vision
- **Partitioning:** The `chat_messages` and `trust_history` tables will grow exponentially. We will implement PostgreSQL Table Partitioning by date (e.g., monthly partitions) as user volume scales into the millions.
