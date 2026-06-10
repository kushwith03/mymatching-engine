# PRODUCT REQUIREMENTS DOCUMENT (PRD)

## 1. Executive Summary
MyMatching facilitates the end-to-end flow from discovery to physical meetup. To protect marketplace integrity, the platform enforces strict accountability through Geo-fenced Check-ins and a bifurcated Reputation System.

## 2. Core Functional Requirements (MVP)

### FR1: Trust & Accountability Engine
* **Geo-Check-in:** The frontend must validate the user's GPS is within 100m of the `location_point` before allowing a `CHECKED_IN` status update.
* **No-Show Automation:** A cron job running post-activity marks un-checked-in approved users as `NO_SHOW`, applying a penalty to their `reliability_score` and incrementing their `no_show_count`.
* **Bifurcated Reputation:** Reviews specify whether the reviewee was acting as the Host or a Participant.

### FR2: Activity Engine
* Geospatial tagging and discovery via PostGIS.
* State management: `Open`, `Full`, `Ongoing`, `Completed`, `Cancelled`.
* **Late Cancellation:** Users canceling < 2 hours before start receive an automated minor RS penalty.

## 3. Future Capabilities (Phase 2 & 3 Foundations)

### FR3: Retention Hooks (Phase 2)
* **Communities:** Users can create persistent groups to host private or priority-access activities.
* **Recurring Events:** Organizers can define a `recurrence_rule`. The system will auto-generate child activities weekly.
* **Waitlists:** Users can join a queue. If an approved user drops out, the queue triggers a Redis Pub/Sub event to alert the next user.

### FR4: Monetization & Safety (Phase 3)
* Data models must include `cost_amount` and `currency` now to prepare for future payment gateways.
* Infrastructure must be ready for async webhooks to AWS Rekognition for AI Image moderation.

## 4. Success Metrics
* **No-Show Rate:** Must be < 5%.
* **Time to Match:** Average time from creation to first accepted participant.
