# PRODUCT REQUIREMENTS DOCUMENT (PRD)

## 1. Executive Summary
MyMatching facilitates the end-to-end flow from discovery to physical meetup. The platform prioritizes a Web-First strategy, proving Product-Market Fit via desktop and mobile browsers before migrating to native apps. To protect marketplace integrity, the platform enforces strict accountability through a Dual-Verification Check-in System and a bifurcated Reputation System.

## 2. Core Functional Requirements (MVP)

### FR1: Trust & Accountability Engine
* **The "New User" Baseline:** New users do NOT start with a 0.0 or 5.0 Reliability Score. They are marked as "New User" until they complete 3 activities. Hosts are visually informed that the applicant is new to the platform.
* **Dual-Verification Check-in:**
  1. **Primary (Geo-Check-in):** The frontend requests location permissions and validates the user's GPS is within 100m of the `location_point`.
  2. **Fallback (Host Override):** If GPS fails, the Host can manually mark the user as `CHECKED_IN` via the Organizer Dashboard.
* **No-Show Automation:** A background worker (`mymatching-worker`) runs post-activity. Un-checked-in approved users are marked `NO_SHOW`, applying a penalty (-1.0) to their `reliability_score` and incrementing their `no_show_count`.
* **Bifurcated Reputation:** Reviews specify whether the reviewee was acting as the Host or a Participant.

### FR2: Activity Lifecycle Engine
* **State Management Lifecycle:** `DRAFT` -> `OPEN` -> `FULL` (or `WAITLISTED`) -> `ONGOING` -> `COMPLETED` -> `CANCELLED`.
* Geospatial tagging and discovery via PostGIS.
* **Waitlists (MVP):** If an activity is `FULL`, new applicants enter a `WAITLISTED` state. If an approved user drops out, the background worker automatically alerts the next user in the queue via Web Push Notifications.

### FR3: Cancellation & No-Show Rules
* **Participant Late Cancellation:** Canceling < 2 hours before start triggers a -0.5 RS penalty.
* **Participant No-Show:** Fails to check-in. Triggers a -1.0 RS penalty and a 24-hour ban from joining new activities.
* **Host Cancels:** Excessive host cancellations hurt their `host_rating` and demote their future activities in the feed algorithm.
* **Host No-Show:** If the Host fails to arrive, participants can report "Host No-Show," triggering a manual moderation review and potential permanent ban for the host.

## 3. Future Capabilities (Phase 2 & 3 Foundations)

### FR4: Retention Hooks (Phase 2)
* **Communities:** Users can create persistent groups to host private or priority-access activities.
* **Recurring Events:** Organizers can define a `recurrence_rule`. The system will auto-generate child activities weekly.

### FR5: Monetization & Safety (Phase 3)
* Payments/Refunds infrastructure.
* AI Moderation (Image/Content).
* React Native Mobile App migration.

## 4. Success Metrics
* **No-Show Rate:** Must be < 5%.
* **Time to Match:** Average time from creation to first accepted participant.
