# API SPECIFICATION (REST & WebSocket)

## Base URL: `api.mymatching.com/v1`

---

## Error Handling & Rate Limiting

The API uses standard HTTP status codes. For rate-limited requests, a `429 Too Many Requests` status is returned with a JSON body:

```json
{
  "success": false,
  "code": "TOO_MANY_REQUESTS",
  "error": "Too many requests, please try again later."
}
```

### Rate Limit Tiers
* **Global API:** 100 req/min per IP.
* **OTP Request:** 3 req/hour per phone.
* **OTP Verify:** 5 attempts / 15 mins per phone.
* **Aadhaar Verification:** 2 req/hour and 5 req/day per user.

---

## 1. Authentication
*   `POST /auth/request-otp`: Request OTP for a phone number.
*   `POST /auth/verify-otp`: Verify OTP and establish session. Sets HttpOnly cookies.
*   `GET /auth/google`: Initiates Google OAuth flow.
*   `GET /auth/google/callback`: OAuth callback handler.
*   `POST /auth/refresh`: Rotate refresh tokens.
*   `POST /auth/logout`: Revoke tokens and clear cookies.
*   `GET /auth/me`: Current authenticated user profile. Returns `verification_details` (Name, Age, Gender) for Tier 2+ owners.
*   `POST /feedback`: Submit user feedback. Required: `category`, `message`, `context`.

---

## 2. Activities & Marketplace
*   `GET /activities`: List nearby activities. Query: `lat`, `lng`, `radius`, `category`.
*   `POST /activities`: Create a new activity.
*   `GET /activities/:id`: Detailed view of an activity.
*   `PATCH /activities/:id`: Update or Cancel activity (Owner only).
*   `GET /activities/:id/participants`: List all participants (Approved, Waitlisted).

---

## 3. Participation & Matching
*   `POST /activities/:id/join`: Join/Request to join an activity.
*   `PATCH /participations/:id/cancel`: Withdraw from an activity.
*   `POST /activities/:id/respond`: Approve or Reject a participant (Host only).

---

## 4. Trust & Safety
*   `GET /trust/me`: Current user trust tier and reliability metrics.
*   `POST /users/report`: Submit a safety/conduct report.
*   `POST /users/block`: Block a user from future matching.

---

## 5. Identity Verification
*   `POST /auth/verify-identity/aadhaar`: Upload Aadhaar Offline ZIP.
    *   **Payload:** `zipFile` (binary), `shareCode` (string).
    *   **Action:** In-memory XML parsing, unique hash generation, demographic extraction, and raw data disposal.

---

## 6. Legal & Consent
*   `GET /legal/me/agreements`: List of policy slugs/versions accepted by the user.
*   `POST /legal/me/agreements`: Record acceptance for specific policy IDs.
*   `GET /legal/me/missing-agreements`: Check for unaccepted `GLOBAL_REQUIRED` documents.
*   *Note: Actual document content is served statically by the frontend.*

---

## 7. Attendance Verification
*   `POST /activities/:id/attendance/check-in`: GPS-based self-verification (<100m).
*   `POST /activities/:id/attendance/host-confirm`: Manual attendance override by activity host.

---

## 8. Real-time Communication (WebSocket)
*   **Event `join_room`**: Subscribe to activity updates.
*   **Event `send_message`**: Broadcast chat message to participants.
*   **Event `new_message`**: Incoming message broadcast.
