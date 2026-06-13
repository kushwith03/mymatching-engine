# SECURITY & TRUST (Source of Truth)

## 1. Authentication Integrity
*   **Passwordless Design:** Strictly passwordless (OTP + Google OAuth). No password storage, eliminating brute-force dictionary and rainbow table risks.
*   **JWT Strategy:** delivered via `HttpOnly`, `Secure` (production), and `SameSite=None` cookies. Prevents XSS-based token theft.
*   **Refresh Token Rotation:** Rotating tokens on every `/refresh` call.
*   **Token Reuse Detection:** Presentation of a revoked refresh token triggers an immediate revocation of **all** active sessions for that user to halt potential account takeover.
*   **Stateless OAuth:** Uses HMAC-SHA256 signed `state` parameters to prevent CSRF in the OAuth handshake.
*   **CSRF Protection:** Custom `X-CSRF-Protection` header required for all state-changing (POST, PATCH, DELETE) operations.

## 2. Authorization & Data Privacy
*   **Ownership Enforcement:** All mutations (Create/Update/Delete) strictly validate `req.user.id` against resource owners (e.g., `host_id`).
*   **Attendance Privacy:** GPS coordinates and attendance telemetry are restricted strictly to the activity host (`403 Forbidden` for others).
*   **Communication Privacy:** Join request messages are private between participant and host. Masked (`null`) for all other users in participant listings.
*   **Location Privacy (HMAC-Blur):** 
    *   **Unapproved Users:** Receive coordinates shifted by a deterministic offset (0-200m). The offset is derived via `hmac(activity_id, LOCATION_BLUR_SECRET)`, making it mathematically impossible for clients to reverse-engineer the true location.
    *   **Approved Participants/Hosts:** Receive exact coordinates for navigation and GPS check-in.
*   **PII Protection:** Phone numbers and emails are never exposed in public projections or search results.

## 3. Abuse & Bot Resistance
*   **Redis-Backed Rate Limiting:** Consistent enforcement across scaled instances.
    *   **Global API:** 100 req/min/IP.
    *   **OTP Request:** 3/hour/Phone (Normalized).
    *   **OTP Verify:** 5 attempts/15 mins/Phone (Normalized).
    *   **Activity Creation:** 5/day/User.
    *   **Join Requests:** 20/day/User.
    *   **Feedback:** 5/hour/User.
*   **Pagination Hardening:** Strict server-side ceiling (`max: 100`) on all `limit` query parameters to prevent database resource exhaustion.
*   **Resource Protection:** Aadhaar ZIP extraction uses memory-safe streaming with a 10MB uncompressed limit (Anti-ZIP Bomb). XXE is disabled in the XML parser.

## 4. Observability & Monitoring
*   **Security Audit Logging:** All high-risk events (`LOGIN_SUCCESS`, `TOKEN_REUSE_DETECTED`, `RATE_LIMIT_HIT`) are captured in a structured `[SECURITY_AUDIT]` log with UserID and IP metadata.
*   **Error Sanitization:** In `production`, internal 500 error messages are replaced with generic safety strings to prevent leaking SQL or stack details.
*   **Sentry APM:** Production error tracking and profiling integrated, with exceptions automatically tagged by `user_id`.

## 5. Infrastructure & Deployment
*   **HTTPS Enforcement:** Mandatory SSL for all traffic.
*   **Secure Config:** Application refuses to boot in production if default/insecure secrets are detected.
*   **Username Integrity:** Enforces a 14-day cooldown on username changes to prevent social engineering and handle impersonation risks.

---

---
*Last Comprehensive Security Documentation Audit: June 14, 2026 (Gemini CLI)*
