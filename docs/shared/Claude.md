✦ MyMatching: The Definitive Product & Architecture Blueprint

  This document serves as the absolute source of truth for MyMatching, a platform designed to bridge
  the gap between intent and action by connecting individuals for real-world activities. This
  blueprint consolidates all product vision, architectural design, marketplace strategy, and safety
  protocols into a single onboarding and planning resource.

  ---

  1. Executive Summary
   * What is MyMatching? A hyper-local activity-companion marketplace.
   * Why does it exist? To solve "Digital Loneliness"—the phenomenon where individuals have hundreds
     of digital friends but no one to join them for a Saturday morning badminton game or a weekend
     trek.
   * Vision: To become the world's default platform for physical activity coordination.
   * Mission: To ensure no one misses an activity they love simply because they lack a partner.

  2. Market Problem
   * The Accountability Gap: Existing solutions (Meetup) have no penalty for no-shows, leading to
     50%+ ghosting rates.

  3. Product Vision
   * Platform Philosophy: Action > Browsing. Every design choice must reduce the time from opening
     the app to arriving at the venue.
   * Marketplace Strategy: Use "Trust as Currency." High-intent users are rewarded with visibility;
     low-intent users are penalized with restricted access.

  4. Core Concept
  "MyMatching is a platform for finding people to do activities with in real life."

  5. User Personas
   * The Urban Athlete (Rahul, 26): Needs a competitive badminton partner.
   * The Solo Explorer (Aditi, 23): Wants to travel but seeks group safety.

  6. User Stories
   * "As a Host, I want to see an applicant's No-show history before I approve them."

  7. Product Categories
   * Indoor Sports, Outdoor Sports, Travel, Social (Ph 3)

  8. Discovery System
   * Geospatial Feed: Default view is a list/map of activities within 20km.

  9. Matching System
   1. Discovery: User finds an activity.
   2. Request: User clicks "Join" (optional intro note).
   3. Approval: Host reviews profile (RS, Host Rating, Bio) and approves.
   4. Waitlist (MVP): If full, users join a queue. If an approved user drops, the background worker
      auto-notifies the next in line via Web Push Notification.

  10. Trust & Safety (The TRS)
   * The "New User" Baseline: Users do not receive an RS of 0.0 or 5.0. They are marked as "New User" until 3 completed activities.
   * Reliability Score (RS): A 0.0–5.0 score based on attendance, late cancellations, and ratings.
   * Bifurcated Reputation: Separate ratings for Host Performance vs. Participant Performance.
   * Reporting/Blocking: One-tap reporting and blocking flows.

  11. Cancellation & No-Show System
   * Dual-Verification Check-in:
     1. Primary: Geo-Check-in (GPS < 100m from venue).
     2. Fallback: Host Verification Override via the Organizer Dashboard.
   * Participant No-Show Penalty: Automated -1.0 RS penalty and 24-hour join ban.
   * Participant Late Cancel: < 2 hours before start incurs a -0.5 RS penalty.
   * Host No-Show: Triggers moderation review and potential permanent ban.

  12. Communities & Clubs (Phase 2)
   * Purpose: To prevent "WhatsApp Leakage."

  13. Recurring Events (Phase 2)
   * Uses RRULE. The system auto-generates the next activity.

  14. Social & Nightlife (Phase 3)
   * Requires mandatory Face Verification and SOS Button.

  15. AI Features
   * Future (Ph 3): Compatibility Scoring, AI Image Moderation.

  16. Payment & Revenue System
   * Future (Ph 3): In-app expense splitting, venue booking commissions.

  17. Marketplace Strategy
   * Cold Start: Subsidize "Super-Hosts" to guarantee consistent supply in one specific neighborhood.

  18. Growth Strategy
   * The "Waitlist" Hook: Using scarcity to drive excitement for new neighborhoods.

  19. Monetization
   * Commissions, Venue Lead Gen, Premium "Priority Join".

  20. Technical Architecture
   * Dual-Repo: mymatching-app (React/TS/Vite) and mymatching-engine (Node/TS/Express).
   * Strategy: Web-First development. A high-performance, responsive web application is the primary MVP target.
   * Infrastructure: AWS ECS, PostgreSQL (PostGIS), Redis.
   * Worker Architecture: `mymatching-api` handles REST/Sockets. `mymatching-worker` (BullMQ+Redis) handles async tasks (No-show penalties, waitlists).

  21. Database Overview (PostgreSQL + PostGIS)
   * Soft Deletes: `deleted_at` enforced on all entities for auditability.
   * Activity Lifecycle: DRAFT, OPEN, FULL, ONGOING, COMPLETED, CANCELLED.

  22. Security Architecture
   * Auth: JWTs delivered via HttpOnly, Secure, SameSite=Strict cookies. LocalStorage is forbidden.
   * Privacy: Geofencing Blur (+/- 200m) for public activities.

  23. Product Roadmap
   1. Milestone 1 (Foundation): Auth (HttpOnly), Profiles (New User RS), Core Activity CRUD (Web).
   2. Milestone 2 (Marketplace): Feed, Waitlists, Host Dashboards.
   3. Milestone 3 (Trust Engine): Dual-Check-in (Geo + Host Override), RS Penalty Worker, Web Push Notifications, Report/Block.
   4. Milestone 4 (Retention): Communities, Recurring Events.
   5. Milestone 5 (Scale): React Native Migration, Payments, AI Moderation.

  24. Risks
   * Marketplace: "Ghosting" ruining the host experience (Mitigated by RS & Host Override).

  25. Success Metrics (KPIs)
   * No-Show Rate: Target < 5%.

  26. Competitive Analysis
   * Meetup: No trust/reliability layer.

  27. Why MyMatching Wins
   * Trust-First: We are the only platform that punishes no-shows at the protocol level.

  28. Founder Notes
   * Decision: We are Desktop-First. Desktop browser stability and utility is our first priority.

   * Assumption: People are willing to meet strangers if the reputation system is robust.

  ---
  End of Definitive Source of Truth.
