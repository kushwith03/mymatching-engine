# API SPECIFICATION (REST & WebSocket)

## Base URL: `api.mymatching.com/v1`

## API Standards
* **Authentication:** JWT delivered via `HttpOnly`, `Secure`, `SameSite=Strict` cookies. **Do not** return JWT in JSON payloads to prevent XSS.
* **Pagination:** All list endpoints (Feeds, Chat, Participants) must use cursor-based pagination (`?cursor=xyz&limit=20`) to prevent heavy payloads.
* **Error Handling:** Standardized error format `{ "error": "code", "message": "human readable" }`. HTTP status codes must accurately reflect the error (e.g., 401, 403, 429).

### 1. Authentication
* `POST /auth/request-otp`: Payload `{ phone }` -> Request OTP (Rate limited).
* `POST /auth/verify-otp`: Payload `{ phone, code }` -> Sets HttpOnly Cookies (`access_token`, `refresh_token`).
* `POST /auth/refresh`: Rotates `refresh_token` and issues new `access_token`.
* `POST /auth/logout`: Clears HttpOnly Cookies and revokes `refresh_token`.
* `GET /auth/me`: Current user profile (Authenticated).

### 2. Users & Profiles
* `GET /users/me`: Current user profile.
* `PATCH /users/me`: Update profile (bio, photo, etc).
* `GET /users/:id`: Public profile view.

### 3. Trust & Safety
* `GET /trust/me`: Current user trust profile (Tier, Score, Stats).
* `GET /trust/me/history`: Current user reputation audit trail (Paginated).
* `GET /trust/:userId`: Public trust profile for any user.
* `POST /users/report`: Payload `{ reportedId, activityId, reason, description }` -> Creates moderation queue item.
* `POST /users/block`: Payload `{ blockedId, reason }` -> Prevents future matching and hides activities.

### 4. Activities
* `GET /activities`: Query params: `lat`, `lng`, `radius`, `category`, `cursor`.
* `POST /activities`: Create a new activity.
* `GET /activities/:id`: Detail view + participant list.
* `PATCH /activities/:id`: Update or Cancel (Owner only). Status transitions must follow lifecycle rules.

### 5. Matching & Waitlists
* `POST /activities/:id/join`: Request to join. Automatically assigns to Waitlist if activity is `FULL`.
* `POST /activities/:id/respond`: Payload `{ userId, action: 'APPROVE' | 'REJECT' }` (Owner only).
* `GET /activities/:id/participants`: List approved/pending/waitlisted users (Paginated).

### 6. Attendance Verification (Check-In)
* `POST /activities/:id/check-in`: Payload `{ lat, lng }` -> Verifies participant GPS is within 100m of venue. Updates status to `CHECKED_IN`.
* `POST /activities/:id/verify-attendance`: Payload `{ userId, status: 'CHECKED_IN' | 'NO_SHOW' }` (Owner only) -> Fallback override if GPS check-in fails.

### 7. Chat (HTTP + WebSocket)
* `GET /activities/:id/messages`: Historical messages (Cursor-paginated).
* **WS Event `join_room`**: Payload `{ activityId }`.
* **WS Event `send_message`**: Payload `{ activityId, content }`.
* **WS Event `new_message`**: Broadcasted to room.

### 8. Reviews
* `POST /reviews`: Payload `{ activityId, revieweeId, rating, comment }`.
* `GET /users/:id/reviews`: List reviews for a user.

### 9. Media
* `GET /uploads/presigned-url`: Query `{ filename, mimeType }` -> Returns AWS S3 pre-signed URL for direct client-to-S3 uploads, keeping binary data out of the Node.js API.
