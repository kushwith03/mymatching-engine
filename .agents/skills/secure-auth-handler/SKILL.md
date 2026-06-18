---
name: secure-auth-handler
description: Enforces passwordless Phone OTPs, HttpOnly cookies, and strict CORS policies.
---

# Secure Auth Handler Skill

When modifying the Auth layer of MyMatching, enforce the following security postures:

## Authentication
* **Passwordless Only:** All login flows MUST use Phone OTPs. Do not implement password-based logins.
* **Tokens:** JWTs must be generated and immediately set in `HttpOnly`, `Secure`, `SameSite` cookies. Never return JWTs in the JSON body to the client where they can be accessed via JavaScript (to prevent XSS).

## Security Policies
* **CORS:** Maintain strict CORS policies. Only allow requests from explicitly authorized frontend origins (e.g., localhost:5173 or the production Vercel URL).
* **Rate Limiting:** Ensure the OTP request and verification endpoints are strictly rate-limited using Redis to prevent brute-force and SMS toll fraud attacks.
