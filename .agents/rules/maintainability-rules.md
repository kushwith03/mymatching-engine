# Development & Maintainability Rules

Treat this repository as a real startup product.
Do not treat it like a college project.
Prefer maintainability over shortcuts.
Prefer explicit architecture over magic abstractions.
Business logic belongs in backend services.
Frontend should remain thin.
Trust-related decisions must never be implemented only on the client.

## Workflow Rules
* Optimize for clean architecture, clean git history, and fast iteration.
* **Developer-Controlled Validation:** Do NOT automatically run `npm run dev`, `docker compose up`, or full application startup after every change. Launch only when explicitly requested, for major infra changes, or for milestone verification.
* **Build/Typecheck:** Use judgment. Run build, typecheck, lint, or tests only when a logical unit is complete, a commit is imminent, or validation is genuinely valuable.
* **Error Handling:** If code appears correct but verification is needed, explain the expected behavior and ask the developer to provide real evidence (logs, terminal output) rather than entering endless debugging loops.

## Maintainability Rules
* **Backend File Size Rule:** Target 150-200 lines per file. Hard limit: 250 lines. Files exceeding this must be evaluated for decomposition (except schema definitions, migrations, or configuration maps).
* **Frontend File Size Rule:** Target 100-150 lines. Warning: 150+ lines. Refactor Required: 250+ lines (except route definitions, configuration maps, or design tokens).
* **Single Responsibility Rule:** Every file should have one primary responsibility. Large services/controllers/components must be split into focused modules.
* **Component Responsibility:** Each component should have one primary responsibility. Pages should orchestrate and compose components, not become "component graveyards."
* **Smart vs Dumb Components:** Prefer separation of presentation (components/) and business logic (hooks/, queries/, services/).
* **Reusability Rule:** Actively remove duplication. Extract repeated UI (Buttons, Badges, Cards, Modals, Empty/Loading states) into shared components.
* **Form Rule:** Large forms must be decomposed into focused sections. Validation logic should not live inside JSX.
* **Hook Rule:** Custom hooks should be focused (e.g., `useActivity`, not `useMarketplaceEverything`).
* **React Query vs Zustand:** Server state belongs in React Query. Zustand is strictly for UI/Client state (Modals, Themes, Temp state). Do not duplicate server state in Zustand.
* **Service Decomposition:** Large services/hooks should be split (e.g., `ActivityService` -> `ActivityQueryService`, `ActivityStateService`, `ActivityCrudService`).
* **Worker Rule:** Workers should orchestrate only. Business logic belongs in services; workers should remain thin.
* **Controller Rule:** Controllers should validate, call services, and return responses. No business logic.
* **Repository Rule:** Repositories should only query, persist, and update. No business decisions or state logic.
* **Design System Rule:** All reusable visual elements must adhere to `DESIGN_SYSTEM.md` and `UI_GUIDELINES.md`. Avoid ad-hoc styles and inconsistent visual patterns.
