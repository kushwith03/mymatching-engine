# Remediation Plan - Beta Hardening & Beyond

## 1. Immediate Hardening (Pre-Launch)
*   **Origin Definition:** Define actual production domain in `.env.production` for CORS/CSRF whitelist.
*   **JWT Entropy:** Update secrets to high-entropy strings in production environment.
*   **Seed Data:** Run manual SQL/Script to populate 5 activities in Bangalore for initial testing.

## 2. Phase 2 Automation
*   **FIFO Waitlist:** Update `participation.service.ts` to automatically approve the next user in line when a spot opens.
*   **Report Processing:** Implement the admin-facing moderation queue logic to handle blocks and reports.

## 3. UI/UX Polish
*   **Consistency Sweep:** Align all `rounded-*` classes to `0.5rem` (8px).
*   **Trust Visuals:** Add dynamic CSS border rings to avatars based on `tier`.
*   **Error Pages:** Replace browser-native 404s with a custom `NotFound` page.
