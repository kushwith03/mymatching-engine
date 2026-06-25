# The Trust Engine

This document defines the rules, mathematics, and philosophy behind the MyMatching Trust Engine. It is the most critical system in the platform, acting as the ultimate arbiter of user accountability.

## 1. Philosophy
The core value proposition of MyMatching is the elimination of flakiness and stranger-danger. To achieve this, trust must be empirical, quantified, and inescapable. The system is designed to heavily penalize bad behavior while rewarding consistency. A user's Reliability Score is their currency; without it, they cannot participate.

---

## 2. The Reliability Score
The Reliability Score is a normalized integer ranging from **0 to 1000**.
- **New Users:** Start at an initial baseline score of **500**.
- **Visibility:** Scores are public. Hosts use them to manually approve/reject applicants, or they can set automated minimum score gates on their activities.

### Scoring Matrix
Scores are adjusted automatically by background workers (e.g., `trust.worker.ts`) when an activity concludes or is cancelled.

| Event Type | Score Delta | Description |
| :--- | :---: | :--- |
| **GPS Check-In Verified** | `+5` | User attended and proved presence. |
| **Host Approval** | `+2` | Host manually confirmed attendance (if GPS failed). |
| **Activity Hosted (Success)** | `+10` | Hosted an event with > 0 participants and zero reports. |
| **Late Cancellation** | `-10` | User cancelled within 12 hours of the start time. |
| **No-Show** | `-20` | User did not check-in and host marked them absent. |
| **Chat Moderated** | `-10` | A message was reported and removed by admins/host. |
| **Chat Abuse / Spam** | `-20` | Automated detection of toxic behavior or severe spam. |

---

## 3. Trust Tiers & Progression
Scores map to distinct UI Tiers, represented by specific badge colors and unlocked platform privileges.

1. **New Member (Score: 0 - 550)**
   - *Status:* Baseline.
   - *Restrictions:* Cannot join High-Trust categories (e.g., Travel).

2. **Reliable Member (Score: 551 - 750 + Minimum 5 Activities)**
   - *Status:* Proven consistency.
   - *Privileges:* Unlocks standard activity creation.

3. **Trusted Member (Score: 751 - 900 + Gov ID Verification)**
   - *Status:* Highly vetted.
   - *Privileges:* Can join/host any category.

4. **Elite Member (Score: 901 - 1000 + Top 1% Volume)**
   - *Status:* The platform's best users.
   - *Privileges:* Can bypass waitlists, access "Need Players Now" instantly.

---

## 4. Penalties & Enforcement

### The "Death Spiral"
Because negative events carry 4x the weight of positive events, a single No-Show (-20) wipes out four successful attendances (+20). This severe ratio is intentional.

### Automatic Exile
If a user's score drops below **300**, the system implements severe restrictions:
- All active `APPROVED` participations are immediately switched to `CANCELLED`.
- The user is soft-banned (cannot join or host activities) and must appeal via support.

---

## 5. Identity Verification
While the Reliability Score measures *behavior*, the Identity Tier measures *verifiability*.
- **Tier 1:** Firebase Phone Auth verified.
- **Tier 2:** Google Auth / Corporate Email verified.
- **Tier 3:** Government ID (Stripe Identity) verified.

*Rule:* A user cannot reach "Trusted Member" status without reaching Identity Tier 3, regardless of how many activities they attend.

---

## Future Scope

### Current Implementation
The deterministic scoring logic (Fixed Integer Math) is fully implemented. The scoring is strict, transparent, and easy for users to understand.

### Planned Improvements
- Implementation of "Score Decay." If a user does not participate in an activity for 6 months, their score will slowly regress toward the baseline (500) to prevent stagnant accounts from holding high status indefinitely.

### Future Vision
- **Trust Prediction AI:** Using machine learning to evaluate user velocity and behavior to predict flakiness *before* it happens, assigning an internal risk score to warn hosts.

### Long-Term Vision
- **Cross-Platform Trust Passport:** Allowing external platforms (e.g., Airbnb, local sports leagues) to query the MyMatching Trust API to vet strangers in their own ecosystems.
