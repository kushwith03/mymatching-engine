# DATABASE SCHEMA & ARCHITECTURE

## Core Principles
* **Engine:** PostgreSQL 16 + PostGIS.
* **Integrity:** Strict Foreign Keys with `ON DELETE CASCADE`.
* **Privacy:** JSONB metadata for non-searchable demographic data; immediate disposal of raw identity documents.
* **Soft Deletes:** `deleted_at` timestamps on all transactional entities.

---

## 1. Identity & Verification

### `users`
Core user record.
* `identity_tier` (Int): 0 (Google), 1 (Phone), 2 (Government ID).
* `phone_number` (String, Unique): Verified via OTP.
* `primary_email` (String, Unique): Verified via Google.

### `user_identities`
Stores linked auth providers.
* `provider` (GOOGLE, OTP).
* `provider_id`: Unique anchor from provider.

### `user_verifications`
Historical audit trail for high-trust verifications.
* `type`: (e.g., IDENTITY_GOV).
* `status`: (VERIFIED, REJECTED).
* `metadata` (JSONB): Stores **verified_name**, **verified_age**, **verified_gender**, and **verified_masked_id**. raw data is NOT stored.

---

## 2. Trust Engine

### `trust_history`
Granular log of every reliability score change.
* `event_type`: (NO_SHOW, ACTIVITY_COMPLETED, etc).
* `points_delta`: (Decimal).
* `new_score`: Snapshot after event.

### `user_restrictions`
Active bans or limitations.
* `type`: (NO_SHOW_BAN).
* `expires_at`: Automatic expiration timestamp.

---

## 3. Activities & Matching

### `activities`
* `location_point`: GEOGRAPHY(Point) for spatial indexing.
* `status`: (OPEN, FULL, ONGOING, COMPLETED).

### `activity_participants`
Matching relationship between users and activities.
* `status`: (APPROVED, WAITLISTED, CHECKED_IN, NO_SHOW).
* `waitlist_position`: Integer for FIFO queue management.

---

## 4. Legal & Compliance

### `policies`
Registry of all platform legal documents.
* `slug`: (terms_of_service, privacy_policy).
* `version`: (e.g., 2.0).
* `policy_scope`: (GLOBAL_REQUIRED, GLOBAL_OPTIONAL).

### `user_agreements`
Audit trail of user consent.
* `policy_version`: Snapshot at time of agreement.
* `ip_address`, `user_agent`: For legal non-repudiation.

---

## 5. Support & Feedback

### `feedback`
User-submitted feedback during Closed Beta.
* `category`: (BUG, FEATURE_REQUEST, SAFETY, ACCOUNT, OTHER).
* `message`: (Text).
* `status`: (NEW, REVIEWED, RESOLVED).
* `priority`: (LOW, NORMAL, HIGH, CRITICAL).
* `context` (JSONB): Store `pageUrl`, `userAgent`, `appVersion`.

---

## 6. Indexing Strategy
* **GIST (`activities.location_point`)**: Required for `ST_DWithin` spatial searches.
* **Compound (`activity_participants.activity_id`, `status`)**: Optimizes participant list retrieval.
* **Partial (`activity_participants.activity_id`, `waitlist_position`)**: WHERE `status = 'WAITLISTED'`.
