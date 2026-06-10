# SYSTEM DESIGN

## Architecture Overview
A monolithic Node.js/TypeScript backend for the MVP to minimize dev-ops overhead, designed for horizontal scaling.

## Components

### 1. Application Layer (Node.js/Express)
* Stateless API servers.
* Handles business logic, validation, and orchestration.

### 2. Real-time Layer (Socket.io + Redis)
* **Redis Pub/Sub:** Used to synchronize messages across multiple Socket.io nodes.
* **Sticky Sessions:** Required at the Load Balancer for WebSocket stability.

### 3. Data Persistence
* **PostgreSQL:** Source of truth for all relational data.
* **PostGIS:** Specialized geography functions for "Find within X km" queries.

### 4. Cache & Queue (Redis)
* **Caching:** Store frequently accessed "Nearby Activities" to reduce DB load.
* **Rate Limiting:** Protect OTP and Login endpoints.

### 5. Media Storage (AWS S3)
* Profiles and activity images stored as objects.
* Serve via CloudFront (CDN) for low-latency image loading.

### 6. External Services
* **Google Maps API:** For Place Autocomplete (Address to Lat/Lng) and Map Rendering.
* **SMS Gateway:** Twilio or Firebase Auth for OTP delivery.

## Scalability Path
* **Phase 1:** Single RDS instance, Single ECS/App instance.
* **Phase 2:** Read Replicas for PostgreSQL; Auto-scaling groups for the API.
* **Phase 3:** Extract Chat into a microservice if message volume exceeds API capacity.
