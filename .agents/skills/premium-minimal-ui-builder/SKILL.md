---
name: premium-minimal-ui-builder
description: Instructs the agent to use a deep trust green palette, Tailwind CSS, Zustand for local state, and TanStack Query for server data.
---

# Premium Minimal UI Builder Skill

When building or refactoring UI components for MyMatching, strictly adhere to the following guidelines:

## Styling & Theme
* **Palette:** Rely heavily on the "deep trust green" (#064E3B) primary color to convey professionalism, reliability, and calm.
* **Framework:** Use Vanilla CSS or strictly structured Tailwind CSS (if configured). Do not use inline styles.
* **Layout:** Design for a Desktop-first experience (1280px+). Do NOT constrain the layout to a centered mobile-width column. Use Split-View Discovery (Cards + Map) wherever applicable.

## State Management
* **Client State:** Use `Zustand` exclusively for UI/local/temporary state (e.g., modals, themes, active tabs).
* **Server State:** Use `TanStack React Query` exclusively for fetching, caching, and updating server data. Do not duplicate server state into Zustand.

## Components
* Create "Smart" container pages that fetch data and pass it down to "Dumb" presentation components.
* Decompose large components. If a file exceeds 150-200 lines, extract reusable parts.
