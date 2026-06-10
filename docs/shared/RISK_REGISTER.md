# Risk Register - MyMatching MVP

## 1. Technical Risks

| Risk | Impact | Probability | Mitigation |
| :--- | :--- | :--- | :--- |
| **Trust Score Race Condition** | High | Low | Implemented `FOR UPDATE` row-level locking on user records during score updates. |
| **Worker Queue Bloat** | Medium | Medium | Isolated trust jobs into a dedicated queue; plan for auto-scaling workers based on queue depth. |
| **GPS Spoofing** | High | Medium | Server-side distance calculation via PostGIS. Future identity verification (Phase 2). |
| **JWT Refresh Token Leak** | High | Low | Implemented rotation and revocation logic. Strictly HttpOnly cookies. |

## 2. Marketplace Risks

| Risk | Impact | Probability | Mitigation |
| :--- | :--- | :--- | :--- |
| **Cold Start (No Activities)** | High | High | Seed activities by the founding team. Focused marketing on a single city (Bangalore). |
| **No-Show Frustration** | High | Medium | Strict automated penalties (-1.0 RS) and 24h ban. Visual Trust Tiers for vetting. |
| **Platform Leakage (WhatsApp)**| Medium | High | Retain value through automated waitlists, trust audit trails, and integrated reviews. |
| **Host Unreliability** | High | Medium | Bifurcated ratings (Host vs Participant). Host identity verification prompts in Phase 2. |

## 3. Security Risks

| Risk | Impact | Probability | Mitigation |
| :--- | :--- | :--- | :--- |
| **OTP Brute Force** | Medium | Medium | Implemented IP-based rate limiting (3 requests/hour). |
| **Unauthorized Activity Edit** | High | Low | Service-layer host-id validation on all write operations. |
| **XSS/CSRF** | High | Low | JWTs in `HttpOnly` cookies. Strict `SameSite` policy. Required `X-CSRF-Protection` custom header for all mutations. |
