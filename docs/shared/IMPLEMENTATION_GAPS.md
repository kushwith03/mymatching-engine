# Missing Requirements & Implementation Gaps

## 1. Critical Implementation Gaps
*   **Restriction Check in Join Flow:** The `activity_participants` logic missing a check against the `user_restrictions` table.
*   **Automated Activity Finalization:** Missing BullMQ scheduled job to transition activities to `COMPLETED` and trigger outcome processing 2-4 hours post `end_time`.
*   **Production CORS Policy:** Backend currently allows all origins.
*   **CSRF Protection:** No protection for state-changing endpoints (Join, Review, Create).

## 2. Missing UX Requirements
*   **404 Error Screens:** No dedicated UI for non-existent activities or user profiles.
*   **Marketplace Genesis Data:** No script to populate the database with initial activities for beta testers.
*   **Location Permissions UX:** No fallback UI if a user denies location access during GPS check-in.

## 3. Reliability Edge Cases
*   **Host No-Show:** If a host fails to attend their own activity, there is no automated "Host No-Show" penalty implemented yet.
*   **Waitlist Promotion:** Promotion is currently manual (Host-driven). Automated FIFO promotion logic is documented but not implemented in the backend.
