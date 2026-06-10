# Trust Engine Architecture - MyMatching

## 1. Overview
The Trust Engine is the core differentiator of MyMatching. It transforms raw attendance data into a verifiable reliability score (RS), which then determines a user's Trust Tier.

## 2. The Feedback Loop
The engine operates on a feedback loop triggered by activity completion:

1.  **Activity Finalization:** Activity transitions to `COMPLETED` (Manual or Auto-worker).
2.  **Outcome Detection:** `TrustOutcomeService` audits every approved participant.
    *   Verified (GPS/Host) -> `ATTENDED`.
    *   No record -> `NO_SHOW`.
3.  **Trust Event Generation:** Atomic events logged in `trust_history`.
    *   `ATTENDED`: +0.10 RS.
    *   `NO_SHOW`: -1.00 RS + 24h Ban.
4.  **Score Recalculation:** `TrustScoreService` updates user record using `FOR UPDATE` lock.
5.  **Tier Transition:** `TrustTierService` evaluates new score vs thresholds.

## 3. Mutual Review Lock (Reputation Layer)
Complements the quantitative Reliability Score with qualitative feedback:
*   Reviews are created with `is_visible: false`.
*   Revealed only when:
    *   Both parties submit (Mutual Reveal).
    *   48 hours pass (Timeout Reveal).
*   Visible reviews trigger a re-aggregation of the user's `host_rating` or `participant_rating`.

## 4. Key Security Controls
*   **PostGIS Distance Check:** Server-side verification that the check-in point is within 100m of the venue.
*   **Idempotency:** Outcome processing is keyed by `(activity_id, user_id)` to prevent double-counting of rewards or penalties.
*   **Restriction Check:** `participationService` verifies active bans before allowing any join request.
