# Backend Roadmap

This document outlines the strategic technical evolution of the `mymatching-engine`, detailing how we will transition from a robust MVP monolith to a globally scalable service-oriented architecture.

---

## Current State
The backend operates as a highly cohesive Node.js/Express monolith.
- **Completed:** The core Activity Lifecycle (Create -> Join -> Check-in -> Outcome) is stable.
- **Completed:** The Trust Engine reliably processes scores and executes Waitlist promotions via BullMQ.
- **Completed:** Geospatial querying (PostGIS) and Location Blurring are highly optimized.
- **Completed:** Improved TypeScript strictness across Demo controllers and core data generators.
- **Pending:** The Socket.io integration requires formal connection to the generic `chat_rooms` schema.

---

## Next Features (Short-Term: 1-3 Months)
**Goal:** Finalize coordination and community foundations.
- **Socket.io Deployment:** Connect the REST API to the Socket server, enforcing JWT handshake validations and Redis PubSub evictions.
- **Groups & Clubs API:** Build the CRUD operations and database migrations for persistent `groups` and `group_memberships`.
- **Expense Splitter Logic:** Develop the ledger database models to support splitting activity costs equally among approved participants.

---

## Scalability Plan (Mid-Term: 3-6 Months)
**Goal:** Prepare the infrastructure for city-wide scale (10k-50k concurrent users).
- **Socket.io Microservice:** Detach the WebSocket server from the Express monolith. Deploy it as a standalone service scaling horizontally via the `@socket.io/redis-adapter`.
- **Database Read-Replicas:** Route all heavy geospatial `GET /v1/activities` queries to read-replicas, preserving the primary PostgreSQL instance exclusively for `INSERT/UPDATE` operations (Check-ins, Chat messages).
- **Cursor Pagination Fix:** Resolve the edge case in `ActivityQueryService` where pagination fails when sorting by both `is_urgent` and `start_time` across deep page depths.

---

## Future AI Systems (Long-Term)
**Goal:** Transition discovery from chronological to algorithmic.
- **Matching Engine v2:** Implement an ML pipeline (likely Python/FastAPI) that ranks the activity feed based on Affinity Scoring (past categories attended, mutual friends, skill level matching).
- **Flakiness Prediction:** Analyze user interaction velocity (e.g., how quickly they cancel, what time of day they join) to predict the likelihood of a no-show, warning hosts preemptively.

---

## Future Venue Systems
**Goal:** Build the B2B infrastructure for commercial hosts.
- **Inventory APIs:** Allow external partners (Turfs, Cafes) to programmatically sync their unsold slots into the MyMatching marketplace.
- **Escrow & Payments:** Integrate Stripe Connect to hold funds securely until an activity is completed, protecting commercial hosts from revenue loss.

---

## Future Community Systems
**Goal:** Support complex social hierarchies.
- **Teams & Roster Management:** APIs to support competitive sports (e.g., "Bangalore FC" vs "HSR United").
- **Localized Leaderboards:** Background aggregation jobs to calculate and cache rankings based on categories and postal codes.
