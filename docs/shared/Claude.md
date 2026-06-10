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
   * The Problem: Coordination friction. Fragmented WhatsApp groups, subjective skill levels, and
     the lack of accountability (ghosting) make organizing activities a full-time job.
   * Vision: To become the world's default platform for physical activity coordination.
   * Mission: To ensure no one misses an activity they love simply because they lack a partner.

  2. Market Problem
   * Fragmented Discovery: Activities are hidden in private WhatsApp groups or obscure Facebook
     events.
   * Subjective Compatibility: A "Intermediate" player on one platform is a "Beginner" on another.
   * The Accountability Gap: Existing solutions (Meetup) have no penalty for no-shows, leading to
     50%+ ghosting rates.
   * Safety Concerns: Meeting strangers for physical activities (especially travel/nightlife) lacks
     a formal trust layer.

  3. Product Vision
   * Long-term Vision: An AI-augmented ecosystem where your physical social life is as easy to
     manage as your digital calendar.
   * Platform Philosophy: Action > Browsing. Every design choice must reduce the time from opening
     the app to arriving at the venue.
   * Marketplace Strategy: Use "Trust as Currency." High-intent users are rewarded with visibility;
     low-intent users are penalized with restricted access.

  4. Core Concept
  "MyMatching is a platform for finding people to do activities with in real life."
   * Sports: "Need a 4th for doubles at 10 AM tomorrow."
   * Travel: "Joining a group for a 3-day Munnar trip to share costs."
   * Social: "Finding 2 people to go to a Stand-up Comedy show tonight."

  5. User Personas
   * The Urban Athlete (Rahul, 26): Recently moved to a new city; needs a competitive badminton
     partner.
   * The Solo Explorer (Aditi, 23): Wants to travel but seeks the safety and cost-efficiency of a
     group.
   * The Weekend Organizer (Kevin, 34): Manages a regular football group and needs to fill 2 slots
     instantly when people drop out.

  6. User Stories
   * "As a Host, I want to see an applicant's No-show history before I approve them."
   * "As a Participant, I want to see activities within a 15-minute commute of my current location."
   * "As an Organizer, I want to create a recurring game every Tuesday so I don't have to manually
     list it weekly."

  7. Product Categories
  ┌────────────┬─────────────────────────────────┬───────────────────────────────────────────┐
  │ Category   │ Sub-categories                  │ Business Rationale                        │
  ├────────────┼─────────────────────────────────┼───────────────────────────────────────────┤
  │ Indoor     │ Badminton, Table Tennis, Squash │ High frequency, low weather dependency,   │
  │ Sports     │                                 │ urban density.                            │
  │ Outdoor    │ Football, Cricket, Cycling,     │ High viral potential, team-based          │
  │ Sports     │ Trekking                        │ coordination.                             │
  │ Travel     │ Domestic (Ooty, Manali),        │ High ticket, high trust, builds long-term │
  │            │ International                   │ community.                                │
  │ Social (Ph │ Cafes, Comedy, Nightlife        │ Broadest appeal, requires highest safety  │
  │ 3)         │                                 │ verification.                             │
  └────────────┴─────────────────────────────────┴───────────────────────────────────────────┘

  8. Discovery System
   * Geospatial Feed: Default view is a list/map of activities within 20km (Sports) or "Departure
     City" (Travel).
   * Filters: Category, Sub-category, Skill Level (Beginner/Adv), Budget, and Time (Today/Weekend).
   * The "Bowling Pin" Search: If local results are low, the system expands to "Regional Hubs" to
     maintain perceived liquidity.

  9. Matching System
   1. Discovery: User finds an activity.
   2. Request: User clicks "Join" (optional intro note).
   3. Approval: Host reviews profile (RS, Host Rating, Bio) and approves.
   4. Match: Chat room unlocks.
   5. Waitlist (Ph 2): If full, users join a queue. If an approved user drops, the queue
      auto-notifies the next in line.

  10. Trust & Safety (The TRS)
   * Reliability Score (RS): A 0.0–5.0 score based on attendance, late cancellations, and ratings.
   * Bifurcated Reputation: Separate ratings for Host Performance (Accuracy, Punctuality) vs.
     Participant Performance (Fair play, Punctuality).
   * Reporting: One-tap reporting for harassment, fraud, or safety.
   * The Shield: Persistent SOS and Emergency Contact system for high-risk categories (Nightlife).

  11. Cancellation & No-Show System
   * Geo-Check-in (MVP): Participants must click "I'm Here" while GPS < 100m from the venue to prove
     attendance.
   * No-Show Penalty: Automated -1.0 RS penalty and 24-hour join ban for un-checked-in participants.
   * Late Cancellation: Cancellations < 2 hours before start incur a -0.5 RS penalty.

  12. Communities & Clubs (Phase 2)
   * Purpose: To prevent "WhatsApp Leakage."
   * Retention: Users join a "Badminton Club." Activities can be posted to the Club exclusively
     before hitting the public feed.
   * Flow: Meet once on Public Feed -> Join Community -> Repeat activities within the trusted group.

  13. Recurring Events (Phase 2)
   * Use Case: Weekly Tuesday 7 PM Football.
   * Architecture: Uses RRULE (Recurrence Rules). The system auto-generates the next activity 7 days
     in advance and auto-invites previous high-RS participants.

  14. Social & Nightlife (Phase 3)
   * Safety: Requires mandatory Face Verification and SOS Button.
   * Strategy: Rollout only after the "Reliability System" has identified a core group of high-trust
     users.

  15. AI Features
   * Current (MVP): Basic sorting by proximity and time.
   * Future (Ph 3): Compatibility Scoring (Shared interests), AI Image Moderation (Profile/Activity
     photos), and "Ideal Match" suggestions.

  16. Payment & Revenue System
   * Current (MVP): Free-to-use. DB schemas include cost_amount for future-proofing.
   * Future (Ph 3): In-app expense splitting, venue booking commissions, and "Premium Badges" for
     Hosts.

  17. Marketplace Strategy
   * Cold Start: Launch in one city, one neighborhood, one sport (e.g., Badminton in Indiranagar).
   * Liquidity: Subsidize "Super-Hosts" (giving them free court vouchers) to guarantee consistent
     supply.
   * Supply-Side: Make hosting prestigious via "Host Badges."
   * Demand-Side: Ensure every "Join Request" is answered within 4 hours.

  18. Growth Strategy
   * Referrals: "Invite your regular group" (One-tap WhatsApp invite link).
   * Community Growth: Partner with local sports arenas/venues to use MyMatching as their "Finding
     Partners" tool.
   * The "Waitlist" Hook: Using scarcity to drive excitement for new neighborhoods.

  19. Monetization
   1. Commissions: % on expense splitting/travel bookings.
   2. Venue Lead Gen: Charging arenas for "Sponsored Slots."
   3. Premium: "Priority Join" for popular events.
   4. Badges: Paid "Verified Identity" (KYC).

  20. Technical Architecture
   * Dual-Repo: mymatching-app (React/TS/Vite) and mymatching-engine (Node/TS/Express).
   * Strategy: Web-First development. A high-performance, responsive web application is the primary MVP target.
   * Infrastructure: Monolith on AWS ECS, PostgreSQL (Primary), Redis (Cache/PubSub), S3 (Media).

  21. Database Overview (PostgreSQL + PostGIS)
   * Spatial Indexing: GIST index on location_point for O(log n) geo-queries.
   * Entity Integrity: Strict foreign keys and status Enums to prevent inconsistent match states.

  22. Security Architecture
   * Auth: JWT-based Bearer tokens; OTP for verification.
   * Privacy: Geofencing Blur (+/- 200m) for public activities until the user is approved.
   * Infrastructure: VPC isolation; SSL-only traffic.

  23. Product Roadmap
   1. Milestone 1 (Foundation): Auth, Profiles, Core Activity CRUD (Web).
   2. Milestone 2 (The Trust Engine): Geo-check-in (Web), RS Penalty logic, Mutual Review locking.
   3. Milestone 3 (Coordination): Real-time Chat, Group Messaging.
   4. Milestone 4 (Retention): Communities, Recurring Events, Waitlists.
   5. Milestone 5 (Mobile): Migration to React Native for native app store presence.

  24. Risks
   * Marketplace: "Ghosting" ruining the host experience (Mitigated by RS).
   * Technical: Google Maps API costs (Mitigated by caching and debouncing).
   * Safety: Physical altercations (Mitigated by verification and block system).
   * Business: WhatsApp Leakage (Mitigated by Communities/Waitlists).

  25. Success Metrics (KPIs)
   * Match Rate: % of created activities that result in a meeting.
   * No-Show Rate: Target < 5%.
   * T2F (Time to Fill): Target < 4 hours.
   * Retention: 2nd activity participation within 30 days.

  26. Competitive Analysis
   * Meetup: Too broad, no trust/reliability layer, low accountability.
   * Playo: Strong on venues, weak on social/travel discovery.
   * WhatsApp: No discovery, no waitlist management, no reputation tracking.

  27. Why MyMatching Wins
   1. Trust-First: We are the only platform that punishes no-shows at the protocol level.
   2. Niche Liquidity: We don't try to solve "social"; we solve "Badminton at 7 PM."
   3. The "WhatsApp Bridge": We provide the features (Waitlists/RS) that WhatsApp groups can never
      have.

  28. Founder Notes
   * Decision: We are Web-First. Desktop and Mobile-browser stability is our first priority to prove PMF without app store friction.
   * Assumption: People are willing to meet strangers if the reputation system is robust and accessible via any browser.
   * Constraint: No Payments in MVP to avoid legal/financial complexity until PMF is proven.
   * Unresolved: The exact "SOS" response protocol for Nightlife (Phase 3).

  ---
  End of Definitive Source of Truth.
