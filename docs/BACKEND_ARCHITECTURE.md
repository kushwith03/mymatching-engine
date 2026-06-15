# Backend Architecture

This document details the architectural patterns, folder structure, and service layers of the `mymatching-engine` application.

## 1. Overview
The backend is a monolithic Node.js application built with Express and written entirely in TypeScript. It is designed to be highly secure, strictly typed, and performant, utilizing PostgreSQL (with PostGIS) for data storage and Redis for queuing and rate limiting.

### Core Architectural Patterns
- **Monolithic SOA (Service-Oriented Architecture):** The application is a monolith but code is strictly divided into domain-specific modules. Business logic is never placed in controllers or routes.
- **RESTful API:** Endpoints follow strict REST conventions, versioned under `/v1/`.
- **Event-Driven Workers:** Heavy operations (e.g., trust calculations, push notifications, waitlist promotions) are offloaded to Redis-backed BullMQ workers to keep the API responsive.

---

## 2. Folder Structure

```text
src/
├── api/             # Global API routing (e.g., v1 router definition)
├── config/          # Environment variables and external service configs
├── database/        # Knex configuration, migrations, and seeds
├── middleware/      # Global Express middlewares (Auth, Error handler, Rate limiting)
├── modules/         # Feature-based domain modules
│   ├── activity/
│   ├── attendance/
│   ├── auth/
│   ├── chat/
│   ├── notification/
│   ├── participation/
│   ├── trust/
│   └── user/
├── utils/           # Shared utilities (logger, location bluring logic)
├── workers/         # BullMQ queue processors (e.g., trust.worker.ts)
├── app.ts           # Express application setup
└── server.ts        # Server entry point and Socket.io attachment
```

---

## 3. Module Anatomy (The MVC Pattern)
Every folder inside `src/modules/` adheres to a strict Single Responsibility separation:

1. **Routes (`*.routes.ts`):** Maps HTTP methods to Controller functions. Applies route-specific middlewares (e.g., `requireAuth`).
2. **Controllers (`*.controller.ts`):** Extracts data from requests (params, body, user context), calls the appropriate Service, and formats the HTTP response. *Rule: No business logic.*
3. **Services (`*.service.ts`):** The core business logic layer. Validates complex rules (e.g., "Can this user join?"), orchestrates data, and emits events. Large services are split (e.g., `ActivityQueryService` vs `ActivityCrudService`).
4. **Repositories (`*.repository.ts`):** The data access layer. Executes Knex SQL queries. *Rule: No business decisions; only CRUD operations.*
5. **Types (`*.types.ts`):** Zod schemas for input validation and strict TypeScript interfaces for Data Transfer Objects (DTOs).

---

## 4. Background Workers & Queues
To ensure the API remains highly available, asynchronous jobs are pushed to BullMQ queues.

### The Trust Worker (`src/workers/trust.worker.ts`)
This is the primary background processor.
- **Outcome Processing:** When an activity ends, this worker calculates No-Shows vs Attendances and updates the `trust_history` table.
- **Waitlist Promotion:** If a user cancels, the worker queries the next eligible waitlist participant and promotes them to `APPROVED`, firing a notification.
- **Reminders:** Polling jobs schedule notifications (24h, 3h, 1h) prior to an activity's start time.

---

## 5. Future Scope

### Current Implementation
The application is a well-structured Monolith. It easily handles the current load expectations for Beta and allows for rapid iteration without the DevOps overhead of microservices. Socket.io is integrated into the same Node instance.

### Planned Improvements
- Extracting Socket.io into a dedicated microservice using the `@socket.io/redis-adapter` to allow the REST API and WebSocket connections to scale independently.
- Decomposing the massive `activity.service.ts` into smaller, focused orchestration services.

### Future Vision
- **Event-Driven Architecture (EDA):** Transitioning from internal service calls to a true event bus (Kafka or RabbitMQ) where domains listen to `UserJoined` or `ActivityCancelled` events rather than direct service injection.

### Long-Term Vision
- **Microservices:** As the platform scales globally, the monolith will be split by domain: `Identity Service`, `Marketplace Discovery Service` (using OpenSearch), and the `Trust Engine Service`.
