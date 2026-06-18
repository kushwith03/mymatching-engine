---
name: bullmq-redis-orchestrator
description: Provides robust Node.js worker thread patterns for rate-limiting, job retries, and Trust Score calculations.
---

# BullMQ & Redis Orchestrator Skill

For background jobs and Redis interactions in MyMatching:

## BullMQ Background Workers
* **Job Delegation:** Any heavy lifting (e.g., complex Trust Score math, auto-expiring activities, or sending notifications) MUST be offloaded to BullMQ. Do not block the main REST API thread.
* **Thin Workers:** Keep worker files thin. Workers should extract payload data and immediately call a dedicated Service file (e.g., `TrustScoreService`) to do the actual business logic.
* **Resilience:** Configure all BullMQ jobs with appropriate retry limits, backoff strategies (exponential), and timeout values to prevent stalled queues.

## Redis Usage
* Use Redis exclusively for ephemeral, high-speed data: Rate limiting (`express-rate-limit`), Socket.io Pub/Sub adapters, and BullMQ state.
* Do not use Redis as a permanent data store.
