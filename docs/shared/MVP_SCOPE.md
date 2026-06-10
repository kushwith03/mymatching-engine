# MVP SCOPE - Phase 1

## Core Objective
Prove that users are willing to meet strangers based on the platform's reputation system, while severely penalizing bad actors to ensure high marketplace liquidity. This will be initially delivered as a stable **Web Application**.

## In-Scope (The "Must-Haves")

### 1. Authentication & Profile
* Simple OTP Login.
* Bifurcated Profile Stats: "Host Rating" vs "Participant Rating".

### 2. Activity Lifecycle & Trust Enforcement
* **Create/Discover/Join:** Standard location-based feed.
* **The Geo-Check-in:** Users must click "I'm Here" within 100m of the activity location.
* **No-Show Penalties:** Automated Reliability Score drops for accepted users who fail to check-in.
* **Mutual Review Lock:** Ratings are hidden until both parties review or 48h passes (Airbnb style).

### 3. Messaging
* One-to-one and Group chat for accepted participants.

## Out-of-Scope (Deferred for Startup Velocity)

### Phase 2 (Retention & Liquidity)
* **Communities / Clubs:** Formal groups to prevent WhatsApp leakage.
* **Recurring Events:** Weekly automated activity creation (RRULEs).
* **Waitlists:** Queue system for full activities.
* **AI Content Moderation:** Automated image/chat scanning.

### Phase 3 (Monetization & Complex Systems)
* **Payments & Refunds:** Escrow, ledger, venue bookings.
* **Elasticsearch/Kafka:** We stick to Postgres/Redis until scale demands otherwise.
