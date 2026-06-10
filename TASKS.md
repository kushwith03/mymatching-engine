# GRANULAR ENGINE TASKS (Backend)

## Infrastructure
- [ ] Initialize Node.js TypeScript project (`mymatching-api`).
- [ ] Initialize Node.js TypeScript project (`mymatching-worker`).
- [ ] Setup Docker Compose (Postgres + PostGIS + Redis).
- [ ] Setup DB models based on `DATABASE.md` (Ensure `deleted_at` on all tables).
- [ ] Setup BullMQ queues for background tasks.

## Auth & User
- [ ] Implement `POST /auth/send-otp` (Add Rate Limiting).
- [ ] Implement `POST /auth/verify-otp` (Issue HttpOnly Cookie).
- [ ] Implement Profile CRUD (Handle "New User" RS logic).

## Activity & Geo
- [ ] Implement Activity Creation (Validation + Storage).
- [ ] Implement Geospatial Feed (PostGIS `ST_DWithin` + Cursor Pagination).
- [ ] Implement `GET /uploads/presigned-url` (S3 integration).

## Matching Workflow & Waitlist
- [ ] Implement Join Request logic (Assign to Waitlist if `FULL`).
- [ ] Implement Organizer Response logic (Approve/Reject).
- [ ] Implement `mymatching-worker` job for Waitlist Promotion.

## Trust Engine
- [ ] Implement `POST /activities/:id/check-in` (Geo-validation).
- [ ] Implement `POST /activities/:id/verify-attendance` (Host Override).
- [ ] Implement `mymatching-worker` job for post-activity No-Show penalties.
- [ ] Implement `POST /users/report` and `POST /users/block`.
- [ ] Implement Mutual Review submission logic.

## Communication
- [ ] Setup Socket.io Server with Redis Adapter.
- [ ] Implement Room Join/Leave logic based on Approval status.
- [ ] Create API for fetching message history (Cursor paginated).
- [ ] Implement Web Push Notification dispatcher (Approvals, Waitlist alerts).
