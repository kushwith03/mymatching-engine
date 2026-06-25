# API Specification

This document provides a comprehensive overview of the core REST API endpoints exposed by the `mymatching-engine`.

## Global Conventions
- **Base Path:** `/v1`
- **Authentication:** All protected routes require a valid JWT provided via an `HttpOnly` cookie.
- **CSRF:** All `POST`, `PUT`, `PATCH`, and `DELETE` requests must include an `X-CSRF-Token` header.
- **Responses:** Standardized JSON wrapped in `{ data: ... }` or `{ error: ... }`.

---

## 1. Authentication (`/v1/auth`)

### `POST /v1/auth/google`
Authenticates a user via Google OAuth and issues HttpOnly JWT cookies.
- **Auth Required:** No
- **Request Body:** `{ "token": "..." }`
- **Response:** `{ "message": "Login successful." }`

### `POST /v1/auth/firebase-login`
Verifies a Firebase ID token (from Firebase Phone Auth) to link a phone number and establish Trust Tier 1.
- **Auth Required:** Yes
- **Request Body:** `{ "idToken": "..." }`
- **Response:** `{ "user": { "id": "...", "trustScore": 500 } }`

---

## 2. Activities & Marketplace (`/v1/activities`)

### `GET /v1/activities`
Fetches a paginated, geospatial list of activities.
- **Auth Required:** Yes
- **Query Params:** 
  - `lat`, `lng` (Required for proximity filtering)
  - `radius` (Default: 20000 meters)
  - `urgent_only` (Boolean: fetch "Need Players Now" activities)
- **Response:** 
  ```json
  {
    "data": [
      {
        "id": "uuid",
        "title": "Evening Football",
        "start_time": "2026-06-20T18:00:00Z",
        "location_blurred": { "lat": ..., "lng": ... },
        "is_urgent": false
      }
    ],
    "nextCursor": "timestamp_uuid"
  }
  ```

### `POST /v1/activities`
Creates a new activity.
- **Auth Required:** Yes
- **Request Body:** Includes title, description, precise location, time, and trust requirements.
- **Response:** `{ "data": { "id": "new_activity_id" } }`

### `PATCH /v1/activities/:id/urgency`
Toggles the "Need Players Now" mode.
- **Auth Required:** Yes (Must be Host)
- **Request Body:** `{ "is_urgent": true }`

---

## 3. Participations & Attendance (`/v1/activities/:id/...`)

### `POST /v1/activities/:id/join`
Requests to join an activity. Fails if user does not meet Trust/Identity requirements.
- **Auth Required:** Yes

### `POST /v1/activities/:id/attendance/check-in`
Verifies physical presence via GPS.
- **Auth Required:** Yes (Must be APPROVED participant)
- **Request Body:** `{ "lat": 12.935, "lng": 77.611 }`
- **Response:** `{ "message": "Check-in successful" }` (Fails if > 200m away).

---

## 4. Chat (`/v1/chat`)

### `GET /v1/chat/rooms/:roomId/messages`
Fetches paginated chat history for a room.
- **Auth Required:** Yes (Must be Member of Room)
- **Response:** Array of message objects.

---

## 5. Trust Dashboard (`/v1/trust`)

### `GET /v1/trust/profile`
Fetches the current user's complete trust portfolio.
- **Auth Required:** Yes
- **Response:** 
  ```json
  {
    "reliability_score": 850,
    "tier": "TRUSTED",
    "history": [ ... ]
  }
  ```

---

## Future Scope

### Current Implementation
The API is heavily resource-oriented REST and perfectly suits the current frontend architecture using React Query.

### Planned Improvements
- **GraphQL:** Introducing a GraphQL Gateway over the REST API to allow mobile clients to fetch deeply nested profiles (User -> Mutual Friends -> Shared Groups) in a single request.
- **Cursor Pagination Standardization:** Resolving known edge cases with cursor pagination when sorting by both `is_urgent` and `start_time`.

### Future Vision
- **Public API:** Releasing a rate-limited public API allowing third-party venues (e.g., Turfs) to programmatically publish their empty slots directly into the MyMatching marketplace.
