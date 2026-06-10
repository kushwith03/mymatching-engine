# MVP SCOPE - Phase 1

## Core Objective
Prove that users are willing to meet strangers based on the platform's reputation system, while severely penalizing bad actors to ensure high marketplace liquidity. This will be delivered as a stable **Desktop-First Web Application** targeting modern desktop browsers. Mobile responsiveness will be supported but not optimized for the MVP.

## In-Scope (The "Must-Haves")

### 1. Authentication & Profile
* Simple OTP Login (JWTs via HttpOnly Cookies).
* **Trust Hierarchy:** Implementation of New Member, Reliable Member, and Trusted Member tiers.
* Bifurcated Profile Stats: "Host Rating" vs "Participant Rating".

### 2. Activity Lifecycle & Trust Enforcement
* **Create/Discover/Join:** Side-by-side Split View feed.
* **Commitment Step:** Join request requires reliability acknowledgement.
* **Waitlists:**
 Users can queue for full activities. Auto-promoted via `mymatching-worker` if a slot opens.
* **Dual-Verification Check-in:** Primary Geo-Check-in (GPS < 100m) with a Host Override fallback.
* **No-Show Penalties:** Automated RS drops for accepted users who fail to check-in.
* **Mutual Review Lock:** Ratings are hidden until both parties review or 48h passes (Airbnb style).

### 3. Messaging & Notifications
* One-to-one and Group chat for accepted participants (Socket.io).
* **Web Push Notifications:** Real-time browser alerts via Service Workers.

## Out-of-Scope (Deferred for Startup Velocity)

### Phase 2 (Retention & Liquidity)
* **Communities / Clubs:** Formal groups to prevent WhatsApp leakage.
* **Recurring Events:** Weekly automated activity creation (RRULEs).
* **Native Mobile Apps (React Native):** Relegated to future phases once web PMF is proven.

### Phase 3 (Monetization & Complex Systems)
* **Payments & Refunds:** Escrow, ledger, venue bookings.
* **AI Content Moderation:** Automated image/chat scanning.
* **Elasticsearch/Kafka:** We stick to Postgres/BullMQ/Redis until scale demands otherwise.
