# Launch Blockers - MyMatching MVP Beta

The following issues must be resolved before the system is opened to non-founding users to ensure marketplace integrity and data security.

## 1. Backend Restriction Enforcement (CRITICAL)
*   **Description:** Users with an active ban (e.g., from a no-show) can still join activities via API if they know the endpoint.
*   **Fix:** Add `trustService.checkRestrictions(userId)` to `participationService.createJoinRequest`.

## 2. Activity Auto-Completion Job (CRITICAL)
*   **Description:** If a host fails to manually "Complete" an activity, no participants ever receive points, and no penalties are applied. This breaks the Trust Engine loop.
*   **Fix:** Implement a BullMQ cron or scheduled job to auto-complete activities 2 hours after their `end_time`.

## 3. Production Security Configuration (HIGH)
*   **Description:** Permissive CORS and lack of CSRF headers on write operations.
*   **Fix:** Whitelist production origins and implement CSRF mitigation (e.g., custom header or Double-Submit cookie).

## 4. Cold-Start Seed Data (HIGH)
*   **Description:** New users see a blank marketplace.
*   **Fix:** Implement a "Seed Script" or UI for founding users to easily populate initial local activities.
