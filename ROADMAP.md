# ENGINE ROADMAP (Backend)

## Milestone 1: The Core Loop (MVP - Sprint 1-2)
* PostgreSQL + PostGIS Setup.
* OTP Auth (HttpOnly Cookies) & User CRUD (including `host_rating`, `participant_rating`, "New User" baseline).
* Activity CRUD & Geospatial Feed query (`ST_DWithin`) with Cursor Pagination.
* Join Request / Approve workflow + Waitlist integration (Waitlist is an MVP requirement).

## Milestone 2: Trust & Enforcement (MVP - Sprint 3-4)
* Dual-Verification API (`POST /activities/:id/check-in` and `POST /activities/:id/verify-attendance`).
* `mymatching-worker` setup (BullMQ + Redis) for background tasks.
* Worker jobs: Automated No-Show penalties, RS recalculations, Waitlist queue promotion.
* Mutual Review locking API.
* Moderation APIs (`/users/report`, `/users/block`).

## Milestone 3: Communication (MVP - Sprint 5)
* Socket.io implementation with Redis Adapter.
* Chat message persistence (soft deletes).
* Web Push Notifications (Service Workers API) for offline alerts (Approvals, Waitlist Promoted).

## Milestone 4: Retention & Liquidity (Phase 2)
* Communities/Clubs CRUD & membership logic.
* Recurring Events engine (RRULE parsing and automated activity generation).

## Milestone 5: Monetization & Safety (Phase 3)
* Ledger and Stripe/Razorpay integration.
* Async workers for AI Content/Image Moderation.
