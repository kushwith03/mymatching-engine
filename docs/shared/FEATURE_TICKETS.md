# Feature Backlog & Ticket List - MyMatching

## 1. Authentication (Core)
| ID | Title | Priority | Status | Acceptance Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **FT-001** | Phone OTP Login | Critical | **Complete** | OTP sent via SMS (mock), JWT cookie issued. |
| **FT-002** | User Onboarding | High | **Complete** | Profile (Name, City) created post-auth. |
| **FT-003** | Logout & Rotation| Medium | **Complete** | Refresh token rotated; cookies cleared. |

## 2. Activity Marketplace
| ID | Title | Priority | Status | Acceptance Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **FT-101** | Activity Creation | Critical | **Complete** | Map coordinates + metadata stored. |
| **FT-102** | Split-View Discovery| High | **Complete** | side-by-side feed and persistent map. |
| **FT-103** | Category Filtering | Medium | **Complete** | Indoor/Outdoor/Travel filters functional. |
| **FT-104** | Activity Detail | High | **Complete** | Host Trust prominent; schedule visible. |

## 3. Participation & Waitlists
| ID | Title | Priority | Status | Acceptance Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **FT-201** | Join Request | Critical | **Complete** | Commitment modal acknowledgment. |
| **FT-202** | Host Approvals | Critical | **Complete** | Host can Approve/Reject from dashboard. |
| **FT-203** | Auto-Waitlist | High | **Complete** | Joiner waitlisted if capacity is full. |
| **FT-204** | Cancel Participation| High | **Complete** | Early vs Late cancellation logic triggered. |

## 4. Trust Engine & Accountability
| ID | Title | Priority | Status | Acceptance Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **FT-301** | Reliability Score | Critical | **Complete** | Scores updated atomically via events. |
| **FT-302** | GPS Check-in | Critical | **Complete** | Verification within 100m of venue. |
| **FT-303** | Mutual Review Lock | Critical | **Complete** | Reviews revealed post-double-submit/48h. |
| **FT-304** | Auto-Penalties | Critical | **Complete** | No-shows trigger score drop and 24h ban. |
| **FT-305** | Trust Dashboard | High | **Complete** | Tier progression and audit trail visible. |

## 5. Upcoming Phase 2 Backlog
| ID | Title | Priority | Status | Dependencies |
| :--- | :--- | :--- | :--- | :--- |
| **FT-901** | Real-time Chat | High | Pending | Activity approval. |
| **FT-902** | Web Push Alerts | High | Pending | Service Worker integration. |
| **FT-903** | FIFO Auto-Promotion| Medium | Pending | Waitlist implementation. |
| **FT-904** | Identity Verification| Low | Pending | Third-party provider. |
