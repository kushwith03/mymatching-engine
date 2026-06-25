# SYSTEM DESIGN

## Architecture Overview
The backend is split into two logical Node.js/TypeScript processes to decouple synchronous API traffic from heavy asynchronous background tasks, ensuring high availability and event loop stability.

## Core Components

### 1. `mymatching-api` (Application Layer)
* **Tech:** Node.js / Express.
* **Role:** Stateless API servers handling synchronous REST requests (Auth, Activity CRUD, Feed queries).
* **Real-time:** Hosts the Socket.io server for chat and live UI updates.

### 2. `mymatching-worker` (Background Processing)
* **Tech:** Node.js / BullMQ + Redis.
* **Role:** Dedicated worker process to handle CPU-intensive or scheduled tasks without blocking the API event loop.
* **Tasks:**
  * Activity status transitions (e.g., OPEN -> ONGOING -> COMPLETED).
  * Automated No-Show penalty execution (RS recalculations).
  * Check-in reminder dispatch.
  * Waitlist queue promotion logic.

### 3. Data Persistence
* **PostgreSQL (Primary DB):** Source of truth for all relational data.
* **PostGIS:** Specialized geography functions for proximity queries.

### 4. Real-time & Caching (Redis)
* **Pub/Sub:** Synchronizes messages across multiple `mymatching-api` Socket.io nodes.
* **Job Queue:** Backs BullMQ for the `mymatching-worker`.
* **Caching & Rate Limiting:** Protects endpoints and stores temporary session state.

### 5. Notification Architecture (Web-First)
* **Mechanism:** Web Push Notifications via Service Workers and the standard Push API.
* **Role:** Delivers crucial alerts (Join Approvals, Waitlist Promotions, Chat Messages) directly to desktop browsers even when the app is backgrounded. Mobile-responsive browser support is secondary. Mobile-native push (APNs/FCM) is deferred to the Phase 2 React Native migration.

### 6. Media Storage (AWS S3)
* Profiles and activity images stored as objects.
* Serve via CloudFront (CDN) for low-latency image loading.

### 7. External Services
* **Google Maps API:** For Place Autocomplete and Map Rendering.
* **Phone Verification:** Firebase Phone Auth handles Trust Tier 1 verification.

## Scalability Path
* **Phase 1 (MVP):** Single PostgreSQL RDS instance. Auto-scaling ECS tasks for `mymatching-api`. 1-2 ECS tasks for `mymatching-worker`.
* **Phase 2:** Read Replicas for PostgreSQL. Dedicated Elasticsearch for full-text search.
* **Phase 3:** Extract Chat into a dedicated `mymatching-realtime` microservice to isolate high-throughput WebSocket traffic from standard REST traffic.
