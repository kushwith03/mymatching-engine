# ENGINE ROADMAP (Backend)

## Milestone 1: The Core Loop (MVP - Sprint 1-2)
* PostgreSQL + PostGIS Setup.
* OTP Auth & User CRUD (including `host_rating`, `participant_rating`).
* Activity CRUD & Geospatial Feed query (`ST_DWithin`).
* Basic Join Request / Approve workflow.

## Milestone 2: Trust & Enforcement (MVP - Sprint 3-4)
* Geo-fenced Check-in API (`POST /activities/:id/check-in`).
* Automated No-Show and Late Cancellation penalty logic (Cron jobs).
* Mutual Review locking API.

## Milestone 3: Communication (MVP - Sprint 5)
* Socket.io implementation with Redis Adapter.
* Chat message persistence.

## Milestone 4: Retention & Liquidity (Phase 2)
* Waitlist Queue logic via Redis Pub/Sub.
* Communities/Clubs CRUD & membership logic.
* Recurring Events engine (RRULE parsing and automated activity generation).

## Milestone 5: Monetization & Safety (Phase 3)
* Ledger and Stripe/Razorpay integration.
* Async workers for AI Content/Image Moderation.
