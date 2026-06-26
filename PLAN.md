# ENGINE DEVELOPMENT PLAN (Backend)

## Technical Strategy
* **Architecture:** Split into `mymatching-api` (REST/WebSockets) and `mymatching-worker` (BullMQ).
* **Database:** PostgreSQL (PostGIS) with Soft Deletes on all major entities.
* **Authentication:** JWTs in HttpOnly Cookies for Web-First security.

## Milestone 1: The Core Loop (Sprints 1-2)
* Project setup (`mymatching-api` + TS, Linting, Docker).
* Database modeling and migrations (including `deleted_at`).
* Auth flow: Gamified Sequential Funnel (Google -> Firebase Phone Auth -> Aadhaar) with HttpOnly Cookies.
* Auth Recovery: Secure opaque token generation and Brevo SMTP email delivery for password resets.
* Basic User Profile CRUD + "New User" RS logic.
* Activity Creation engine & PostGIS geospatial search (Cursor paginated).
* Join Request/Approval workflow & Waitlist queue assignment.

## Milestone 2: Trust & Enforcement (Sprints 3-4)
* Setup `mymatching-worker` (BullMQ + Redis).
* Dual-Verification API (Geo-Check-in & Host Override).
* Background Jobs: No-Show penalties, RS recalculations, Waitlist promotion.
* Trust APIs (Reporting, Blocking, Mutual Reviews).
* Media API (`/uploads/presigned-url`).

## Milestone 3: Communication & Polish (Sprints 5-6)
* Socket.io implementation.
* Group and 1-to-1 chat logic with message persistence.
* Web Push Notification integration for browser alerts.
* Comprehensive testing and performance tuning.
* Production environment setup (AWS ECS/RDS/ElastiCache).
