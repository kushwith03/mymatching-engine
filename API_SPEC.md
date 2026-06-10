# API SPECIFICATION (REST & WebSocket)

## Base URL: `api.mymatching.com/v1`

### 1. Authentication
* `POST /auth/send-otp`: { phone } -> Request OTP.
* `POST /auth/verify-otp`: { phone, code } -> Returns JWT.

### 2. Users
* `GET /users/me`: Current user profile.
* `PATCH /users/me`: Update profile (bio, photo, etc).
* `GET /users/:id`: Public profile view.

### 3. Activities
* `GET /activities`: Query params: `lat`, `lng`, `radius`, `category`, `search`.
* `POST /activities`: Create a new activity.
* `GET /activities/:id`: Detail view + participant list.
* `PATCH /activities/:id`: Update or Cancel (Owner only).

### 4. Matching (Join Requests)
* `POST /activities/:id/join`: Create a `PENDING` request.
* `POST /activities/:id/respond`: { userId, action: 'APPROVE' | 'REJECT' } (Owner only).
* `GET /activities/:id/participants`: List approved/pending users.

### 5. Chat (HTTP + WebSocket)
* `GET /activities/:id/messages`: Historical messages (Paginated).
* **WS Event `join_room`**: Payload `{ activityId }`.
* **WS Event `send_message`**: Payload `{ activityId, content }`.
* **WS Event `new_message`**: Broadcasted to room.

### 6. Reviews
* `POST /reviews`: { activityId, revieweeId, rating, comment }.
* `GET /users/:id/reviews`: List reviews for a user.
