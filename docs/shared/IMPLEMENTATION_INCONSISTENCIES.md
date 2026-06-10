# Implementation Inconsistencies Report

## 1. Resolved Inconsistencies (Verified)
The following critical deviations identified in previous audits have been successfully resolved:
*   **Restriction Check (Fixed):** Backend now enforces bans in the `participationService`.
*   **Trust Automation (Fixed):** Auto-completion worker is now active and recurring.
*   **Security (Fixed):** CSRF protection and CORS origin whitelisting are in place.

## 2. Minor UX/Style Deviations
*   **Typography:** Small variations in font-weight between `DESIGN_SYSTEM.md` and some placeholder components (e.g., "Marketplace Content" stubs).
*   **Borders:** A few cards use `rounded-xl` (12px) instead of the strictly mandated `0.5rem` (8px) from `UI_GUIDELINES.md`.
*   **Avatar Borders:** The tier-specific border colors are implemented via text-labels in the sidebar but are not yet fully visible as distinct CSS rings on all avatars.

## 3. Prioritized Inconsistencies (Post-MVP)
*   **Waitlist Automation:** Requirements mentioned FIFO auto-promotion. Current implementation requires manual Host approval for all waitlisted members.
*   **Host No-Show:** While participant no-shows are automated, host no-shows still require manual reporting to trigger penalties.
