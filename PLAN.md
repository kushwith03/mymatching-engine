# ENGINE DEVELOPMENT PLAN (Backend)

## Methodology
* **Agile/Scrum:** 2-week sprints.
* **CI/CD:** Automated testing and deployment to Staging/Production via GitHub Actions.

## Milestone 1: Foundation (Sprints 1-2)
* Project setup (TS, Linting, Docker).
* Database modeling and migrations.
* Auth flow (OTP Send/Verify).
* Basic User Profile CRUD.

## Milestone 2: The Marketplace (Sprints 3-4)
* Activity Creation engine.
* PostGIS geospatial search implementation.
* Join Request/Approval workflow.
* Feed optimization and caching.

## Milestone 3: Communication (Sprint 5)
* Socket.io implementation.
* Group and 1-to-1 chat logic.
* Message persistence in Postgres.

## Milestone 4: Polish & Launch (Sprint 6)
* Ratings and Reviews system.
* Image upload (S3) integration.
* Comprehensive testing and performance tuning.
* Production environment setup (AWS).
