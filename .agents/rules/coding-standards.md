# Coding Rules & Permanent Standards

AI-generated code is allowed.
Keep code production quality.
Do not generate excessive comments.
Only add comments when the reasoning is non-obvious or critical.
Avoid dead code.
Avoid placeholder implementations unless explicitly requested.

## Permanent Coding Standards
* **TypeScript & General**: Strict type safety. No `any` types. Explicit DTOs.
* **Naming Conventions**:
  * Files: kebab-case for backend modules/routes (e.g. `auth.routes.ts`), PascalCase for React component files (e.g. `ActivityCard.tsx`), camelCase for hooks (e.g. `useUser.ts`).
  * Code: camelCase for variables/functions.
  * Database: snake_case for tables and columns.
* **Backend Folder Convention**: Feature-based modules inside `src/modules/<module-name>/` (containing controller, service, repository, routes, types, validations).
* **API Conventions**: REST endpoints versioned `/v1/...`. Stateless design. JWT in HttpOnly cookies + CSRF protection.
* **Database Conventions**: Knex migrations. Columns must support soft deletes (`deleted_at`).
* **React Conventions**: TanStack Query (React Query) for server state; Zustand for UI/client state. Functional components.
