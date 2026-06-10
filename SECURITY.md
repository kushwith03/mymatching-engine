# SECURITY & TRUST

## Authentication & Authorization
* **JWT:** Standard Bearer tokens for API security.
* **RBAC:** Simple Role-Based Access Control (User vs. Admin).
* **Ownership Middleware:** Ensure only the creator of an activity can approve requests or cancel it.

## Data Privacy (PII)
* **Phone Numbers:** Never exposed in the API. Masked even in the "Accepted" state until a user chooses to share.
* **Location Privacy:** Activities should not show the exact house address in the public feed; only a 100m fuzzy radius or venue name.

## Abuse Prevention
* **Rate Limiting:** Global limits on API requests; strict limits on OTP generation (e.g., max 3 per hour per IP).
* **Content Moderation:** Basic keyword filtering for activity descriptions and chat.
* **User Reporting:** One-tap "Report User" in profile and chat. Reported users are flagged for manual admin review.

## Infrastructure Security
* **HTTPS Only:** SSL/TLS for all traffic.
* **VPC:** Database and Redis instances placed in private subnets, not accessible from the public internet.
* **CORS:** Strict whitelist of allowed frontend domains.
