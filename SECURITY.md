# SECURITY & TRUST

## Authentication & Authorization
* **JWT Strategy:** JWTs MUST be delivered and stored via `HttpOnly`, `Secure`, `SameSite=Strict` cookies. Storing JWTs in `localStorage` or `sessionStorage` is strictly forbidden to prevent XSS exfiltration.
* **RBAC:** Simple Role-Based Access Control (User, Admin, SuperAdmin).
* **Ownership Middleware:** Ensure only the creator of an activity can approve requests, verify attendance (host override), or cancel the event.

## Authentication Integrity (OAuth & OTP)
* **Stateless Handshake:** Google OAuth uses a cryptographically signed, timestamped `state` parameter (HMAC-SHA256) to prevent CSRF without relying on fragile cross-domain cookies.
* **Token Isolation:** Third-party tokens (Google ID/Access) are processed in memory and **never** stored in the database or sent to the browser.
* **Collision Policy:** Strict "No Auto-Merge" rule. If an OAuth email matches an existing OTP account, the user is forced to log in via OTP and link the account manually to prevent account takeover.
* **Ban Enforcement:** The `UnifiedIdentityService` verifies active restrictions before every login or linking operation. A ban on a `user_id` invalidates all attached identities.
* **Verification Tiers:** 
  * Tier 0 (Google Only): Restricted permissions (No hosting).
  * Tier 1 (Phone Verified): Full platform access.

## Data Privacy (PII)
* **Phone Numbers:** Never exposed in the API. Fully masked.
* **Location Privacy:** 
  * Public Feeds: Geofencing Blur applies a +/- 200m randomized offset to `location_point` in API responses for non-approved users to prevent venue stalking.
  * Approved Users: Receive exact coordinates to facilitate the physical meetup and Geo-Check-in.

## Abuse & Fraud Prevention
* **Rate Limiting:** IP-based and User-based rate limiting on all REST and WebSocket endpoints via Redis.
* **SMS Toll Fraud Prevention:** The `/auth/send-otp` endpoint must be protected by strict velocity checks (e.g., max 3 requests per IP per hour) and optionally require a Captcha/device fingerprinting solution to prevent bot-driven financial drain.
* **Content Moderation:** Basic keyword filtering for activity descriptions and chat. Future: AWS Rekognition for image uploads.

## Trust Workflows
* **Reporting System:** Users can report others for harassment, spam, or safety issues. Reports immediately enter a moderation queue.
* **Block System:** Blocking a user instantly filters all their past/future activities from the feed and prevents matching.
* **Moderation Actions:** Admins can issue warnings, temporary bans, or permanent bans. Safety-critical reports (Level 3) trigger immediate temporary holds pending review.
* **Appeals:** Users penalized by the automated No-Show system (e.g., due to GPS failure without Host Override) can submit an appeal ticket.

## Infrastructure Security
* **HTTPS Only:** SSL/TLS for all traffic. HSTS enforced.
* **VPC:** Database and Redis instances placed in private subnets, not accessible from the public internet.
* **CORS:** Strict whitelist of allowed frontend domains.
