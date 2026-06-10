# MARKETPLACE STRATEGY - MyMatching

## 1. The Core Equation
**Liquidity > Features.** MyMatching only survives if a user opening the app sees a relevant activity happening within 48 hours, within 10km. 

## 2. Cold-Start Strategy (The "Bowling Pin" Framework)
*   **Hyper-Constrained Launch:** We will NOT launch globally. We will NOT launch multi-category.
*   **Pin 1:** 1 City (e.g., Bangalore). 1 Sub-Region (e.g., Indiranagar/Koramangala). 1 Category (e.g., Badminton).
*   **Tactic:** Subsidize court bookings for 10 "Super-Hosts" to guarantee supply. Demand will follow guaranteed games.

## 3. Supply-Side Strategy (The Organizers)
*   **Goal:** Make hosting frictionless and prestigious.
*   **Mechanic 1 (Recurring Events):** Phase 2 will introduce "Recurring Activities" so hosts set it up once and the app fills their slots automatically every week.
*   **Mechanic 2 (Host Reputation):** Separate "Host Rating" from "Participant Rating." High-rated hosts get priority visibility in the feed and early access to monetization features.

## 4. Demand-Side Strategy (The Participants)
*   **Goal:** Maximize fill rate while ensuring attendance.
*   **Mechanic 1 (Waitlists):** Never turn away intent. If a game is full, users join the waitlist. When someone drops out, an async worker notifies the waitlist instantly.
*   **Mechanic 2 (Frictionless Join):** 1-tap request. 

## 5. Trust & Retention Loops
*   **Trust Tiers (Progression):** New users enter as "New Member" (Silver). As they complete activities and maintain a high RS, they progress to "Reliable" (Green), "Trusted" (Gold), and "Elite" (Platinum). 
*   **Tier Benefits:** Unlocking tiers provides tangible benefits:
    *   **Trusted Member:** Priority in waitlists for popular activities.
    *   **Elite Member:** Ability to moderate local activity communities (Phase 2).
*   **Commitment Friction:** The Join Flow requires an explicit acknowledgement of the No-Show penalty to increase psychological commitment.
*   **Dual-Verification Check-in:**
 Trust is our moat. Users must physically check-in (GPS < 100m) to prove attendance, with a Host Override fallback if GPS fails.
*   **The Ghosting Penalty:** Automated -1.0 Reliability Score drop for No-shows, executed via background worker.
*   **Communities (Phase 2):** After meeting once, users can form a "Community." Future activities can be broadcast to the Community first, then fall back to the public feed if slots aren't filled. This stops "WhatsApp Leakage."

## 6. Success Metrics (KPIs)
*   **Time-to-Fill (T2F):** Average time from activity creation to all slots filled. (Target: < 4 hours).
*   **No-Show Rate:** Percentage of accepted users who fail to check-in. (Target: < 5%).
*   **Match Rate:** % of created activities that actually happen. (Target: > 80%).
*   **Retention:** 2nd-activity participation within 30 days. (Target: > 40%).

## 7. Strategic Risks
1.  **Supply Collapse:** Organizers burn out from managing bad participants. (Mitigation: Strict RS filtering, Host Override).
2.  **Safety Incidents:** A physical altercation. (Mitigation: Mutual reviews, easy blocking, strict reporting workflows).
3.  **Platform Leakage:** Users matching once and moving to WhatsApp. (Mitigation: Communities and in-app waitlists/payments that WhatsApp cannot provide).
