# Deployment Architecture - MyMatching

## 1. Local Development
*   **Engine & App:** Dockerized via `Dockerfile.dev`.
*   **Orchestration:** `docker-compose.yml` manages Postgres, Redis, Engine, and App.
*   **Network:** Inter-service communication via Docker bridge network.

## 2. Production Target (Standard Recommendation)
*   **Infrastructure:** AWS (Elastic Container Service - ECS).
*   **Database:** AWS RDS for PostgreSQL (Multi-AZ for high availability).
*   **Cache/Queue:** AWS ElastiCache for Redis.
*   **Compute:** Fargate (Serverless container execution).
*   **Static Assets:** AWS S3 + CloudFront (CDN) for the React frontend.

## 3. Deployment Strategy
*   **Build:** Multi-stage Docker builds to keep production images thin (Node.js Alpine).
*   **Migrations:** Database migrations (`knex migrate:latest`) run as a pre-deployment task or part of the entrypoint script.
*   **Scaling:** Scale workers independently of the API based on BullMQ queue depth.

## 4. Environment Configuration
Required variables for all environments:
*   `DB_URL`: PostgreSQL connection string.
*   `REDIS_URL`: Redis connection string.
*   `JWT_ACCESS_SECRET`: High-entropy key for access tokens.
*   `JWT_REFRESH_SECRET`: High-entropy key for refresh tokens.
*   `ALLOWED_ORIGINS`: Comma-separated list of whitelisted frontend domains.
