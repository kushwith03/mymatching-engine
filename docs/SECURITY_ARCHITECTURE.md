# Security Architecture

Given the platform's core focus on real-world interactions, security in MyMatching is treated as a paramount liability concern. This document outlines the defensive posture of the backend engine.

## 1. Authentication & Sessions
- **Transport:** JWTs (JSON Web Tokens).
- **Storage:** Access tokens are strictly stored in `HttpOnly`, `Secure`, `SameSite=Strict` cookies. They are never accessible via JavaScript.
- **Lifecycle (RTR):** Refresh Token Rotation is enforced. When an access token expires, the client hits a silent refresh endpoint. The old refresh token is immediately invalidated, and a new one is issued.

## 2. Authorization & Permissions
Authorization is multi-layered, moving from basic REST permissions to deep Trust validations.
1. **Route-Level (RBAC):** Middleware checks if a user is `ADMIN`, `HOST` (owns the specific activity), or `USER`.
2. **Domain-Level (Gates):** The `ParticipationService` evaluates whether a user meets the specific `min_reliability_score` and `require_identity_tier` set by the Host before allowing a join request.
3. **Status-Level:** Even if approved, a user whose global trust score drops below the 300-point threshold has all permissions implicitly revoked via a global middleware check.

## 3. Data Validation
- All incoming HTTP bodies, queries, and params are strictly validated using `zod` schemas.
- Invalid requests automatically yield a `400 Bad Request` with detailed formatting, preventing malformed data from ever reaching the Service layer.

## 4. Abuse Prevention & Privacy
### Location Blurring (Privacy)
- Exact GPS coordinates (`location_point`) are highly sensitive. 
- For users browsing the public marketplace, the backend utilizes PostGIS and an HMAC-based algorithm to intentionally apply a deterministic "jitter" (e.g., up to 500 meters) to the coordinates.
- Only users with `status === 'APPROVED'` receive the precise coordinates required for navigation and check-in.

### Geo-Velocity Checks
- The backend evaluates check-in attempts to prevent GPS spoofing. A user cannot check into an event in Bangalore and another in Mumbai within 10 minutes.

### Device Fingerprinting
- Basic fingerprinting hashes are used to detect banned users attempting to create new accounts (ban evasion).

## 5. Rate Limiting
- Backed by Redis, global endpoints are limited to prevent scraping.
- Sensitive endpoints (Firebase Auth verification, login, join requests) have extremely strict rate limits (e.g., 3 verification attempts per 15 minutes).
- Socket.io chat messages are rate-limited to 5 messages per 10 seconds per user to prevent spam, hooking into the Trust Engine to dock points for violations (`CHAT_SPAM`).

## 6. Moderation
- **Chat:** Hosts have unconditional rights to delete messages in their activity chat.
- **Reporting:** Any user can flag a profile or message. Threshold logic (e.g., 3 unique reports) automatically hides the content pending Admin review and logs to the `audit_logs` table.

---

## Future Scope

### Current Implementation
Standard JWT, robust CSRF protection, location blurring, and basic rate limiting are active and secure.

### Planned Improvements
- Integration of a dedicated WAF (Web Application Firewall) rule set for the API gateway to automatically drop malicious traffic before it hits Node.js.

### Future Vision
- **Automated Toxicity Filters:** Implementing NLP (Natural Language Processing) to scan chat messages in real-time. Toxic messages will be silently dropped before broadcast.

### Long-Term Vision
- **Advanced Liveness Checks:** Integrating 3D facial liveness verification at check-in for extremely high-risk activities (e.g., International Travel).
