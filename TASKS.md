# GRANULAR ENGINE TASKS (Backend)

## Infrastructure
- [ ] Initialize Node.js TypeScript project.
- [ ] Setup Docker Compose (Postgres + PostGIS + Redis).
- [ ] Setup Prisma/TypeORM models based on `DATABASE.md`.
- [ ] Configure S3 bucket for image uploads.

## Auth & User
- [ ] Implement `POST /auth/send-otp` (Mock SMS for now).
- [ ] Implement `POST /auth/verify-otp`.
- [ ] Implement Profile Update with S3 image upload.

## Activity & Geo
- [ ] Implement Activity Creation (Validation + Storage).
- [ ] Implement Geospatial Feed (PostGIS ST_DWithin).
- [ ] Add category/subcategory filtering to feed.

## Matching Workflow
- [ ] Implement Join Request logic.
- [ ] Implement Organizer Response logic (Approve/Reject).
- [ ] Implement "My Activities" view for participants and organizers.

## Chat
- [ ] Setup Socket.io Server with Redis Adapter.
- [ ] Implement Room Join/Leave logic based on Approval status.
- [ ] Create API for fetching message history.

## Trust
- [ ] Implement Review submission logic.
- [ ] Create Review aggregation for User Profile (Avg Rating).
- [ ] Implement basic Report User functionality.
