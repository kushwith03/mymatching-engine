# GLOBAL ARCHITECTURE & STRATEGY

## The Startup Mindset
MyMatching is a real-world product, not a portfolio piece. Every technical decision must prioritize:
1. **Product-Market Fit (PMF):** Does this feature help users meet?
2. **Marketplace Liquidity:** Are there enough activities and participants to make a match likely?
3. **User Retention:** Do users come back for a second activity?
4. **Trust & Safety:** Are users safe meeting strangers?

## Dual-Repository Split
The project is split to ensure clean separation of concerns while maintaining a unified product vision.

### 1. `mymatching-app` (The UX)
* **Responsibility:** UI, State Management, Map Interaction, Real-time Chat UI.
* **Source of Truth:** User Experience & Interaction Design.
* **Direct Access:** APIs & WebSockets only. No direct database access.
* **Strategy:** Desktop-First development. Build a stable, high-performance desktop web application before migrating to mobile-optimized versions or native apps.

### 2. `mymatching-engine` (The Core)
* **Responsibility:** Business Logic, Authentication, Matching Algorithm, Geospatial Search, Data Persistence.
* **Source of Truth:** Business Rules & Data Integrity.
* **Infrastructure:** PostgreSQL/PostGIS, Redis, Socket.io, S3.

## Feature Planning Workflow (The 6-Step Rule)
Before any code is written, every feature must pass through these steps:
1. **Define Business Value:** How does this improve match rate or safety?
2. **Define User Experience:** How does the user discover and interact with it?
3. **Define Backend Requirements:** What APIs and logic are needed?
4. **Define Frontend Requirements:** What components and state are needed?
5. **Define Data Model Impact:** How does the schema change?
6. **Define Scalability Impact:** Will this break at 10,000 concurrent users?

## Source of Truth
* **Product Requirements:** Shared (Root `PRD.md`, `PRODUCT_VISION.md`).
* **Business Rules:** Defined in `mymatching-engine`.
* **User Experience:** Defined in `mymatching-app`.

## Technical Integrity
* **No Academic Overengineering:** Use a monolith (Engine) and a SPA (App) until scale dictates otherwise.
* **Web-First Priority:** Focus on creating a rock-solid Web version initially to prove Product-Market Fit. Move to Mobile once the web core is stable.
* **No Resume Optimization:** Choose the right tool for the job (e.g., PostGIS for geo), not the trendiest tool.
