# Beta Launch Checklist - MyMatching

## 1. Environment & Infrastructure
- [ ] Provision production Database (PostgreSQL 16 + PostGIS).
- [ ] Provision Redis instance for BullMQ.
- [ ] Configure S3 bucket for future media uploads (Phase 1 placeholders exist).
- [x] Set up SSL certificates (TLS 1.3 recommended).
- [x] Whitelist production domain in Backend CORS settings.
- [x] Implement CSRF protection for write operations.
- [x] Implement automated Activity completion via BullMQ.

## 2. Secrets Management
- [ ] Generate high-entropy `JWT_ACCESS_SECRET`.
- [ ] Generate high-entropy `JWT_REFRESH_SECRET`.
- [ ] Configure `DB_URL` with production credentials.
- [ ] Ensure `NODE_ENV` is set to `production`.

## 3. Marketplace Seeding
- [ ] Create 5-10 "Genesis Activities" to avoid the empty feed problem.
- [ ] Set up 2-3 "Trusted Host" accounts with pre-populated ratings to demonstrate the Trust Engine.

## 4. Operational Monitoring
- [ ] Configure Uptime alerts for `/v1/health`.
- [ ] Set up log rotation for `winston`.
- [ ] Verify BullMQ dashboard/monitoring is accessible for the dev team.

## 5. User Onboarding
- [ ] Verify OTP delivery mock logs are visible (or integrate real SMS provider).
- [ ] Test the "Commitment Flow" on 3 different browsers (Chrome, Safari, Firefox).
- [ ] Confirm "Trust Dashboard" updates correctly after a mock no-show.

## 6. Rollback & Disaster Recovery
- [ ] Verify `knex migrate:rollback` works on a staging clone.
- [ ] Document the manual backup command for Postgres.
