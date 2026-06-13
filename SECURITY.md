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
* **Global API Protection:** A global rate limiter (100 req/min) protects the entire API surface from flood attacks. Health check endpoints are excluded to maintain monitoring reliability.
* **SMS Toll Fraud & Brute Force Prevention:** 
    * **OTP Requests:** Max 3 requests per hour per phone number.
    * **OTP Verification:** Max 5 attempts per 15 minutes per phone number.
    * **Normalization:** All phone-based limiters use a centralized normalization utility to prevent bypasses via formatting variations (e.g., country codes, spaces).
* **Identity Verification Protection:** Aadhaar ZIP processing is strictly throttled to prevent resource exhaustion:
    * **Hourly:** 2 attempts per user.
    * **Daily:** 5 attempts per user.
* **Feedback Protection:** 
    * **Hourly:** 5 submissions per user.
* **Infrastructure:** All rate limits are backed by Redis (`rate-limit-redis`), ensuring consistent enforcement across multiple server instances during rolling deployments or horizontal scaling.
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
