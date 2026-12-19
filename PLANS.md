# Cloud AI Study Agent implementation ledger

Read START-CODEX.md for the full acceptance specification. Resume by checking git status and the first open gate. Keep releases off and use disposable services only.

## Assessment • 2026-12-19
main c68b084, clean tracked baseline, untracked START-CODEX.md retained. React feature folders, revocable sessions and private package records are reusable. Browser-only question-text maps lose history. PostgreSQL has overlapping startup DDL and SQL files. Completion depends on polling. The worker clips input. No tracked workflows. Lexora 7b18feb informed the separate tests, one-shot initializer, locked build, role split and seven-day artifacts.

## Ordered gates
- [ ] Foundation → M1. Reproduce Python and frontend baselines. Add isolated setup, SQL upgrade ledger, role separation, health and reconciliation. Require unit, types, lint, OpenAPI, Chromium, PostgreSQL/Redis/Celery, container smoke and CodeQL checks on one SHA. Verify release and rollback simulations before enabling protected deployments.
- [x] M1 practice checkpoint. Persist versioned question IDs, attempts and immutable selections. Test concurrent replay, conflicts, logout, reload, ownership, legacy packages, recent activity, review and retry. Verify browser writes, quotas and responsive keyboard use.
- [ ] M2 in progress. Batch/version private files, validate PDFs and pages, track offsets and coverage, contextual generation and server-resolved evidence. Prove final-page retrieval over 12k characters across two PDFs in sq/en. Reject wrong, removed and foreign references.
- [ ] M3 after M2. Diagnostic, availability and exam preferences, deterministic mastery and spaced reviews, Today and revision history. Verify budgets, missed days, time zones, deadlines and weak-topic intervals under a fake clock.
- [ ] M4 after M3. Frozen timed exams, durable autosave and independent timeout, hidden keys, editable past-paper templates, math, numeric grading and code tracing. Prove concurrent finalization, late rejection and feedback into plans.
- [ ] Beta after M4. Run two-student OS scenario with seven days, 30 minutes/day, two lectures, one past paper, citation, device switch, review and exam. Separately measure opt-in provider quality, coverage, cost, latency and unsupported answers.
- [ ] M5 after beta. Private groups, roles, invitation expiry, explicit grants and revocation. Verify downloads and source permissions after leaving or removal.
- [ ] M6 after M5. Text oral practice then opt-in speech behind a disabled flag. Verify consent, editable transcript, follow-ups, evidence rubric, deletion and raw audio disposal with fake providers.
- [ ] Release readiness throughout. Bound provider usage and retries, sanitize telemetry, document retention, backups and restore. Require staging smoke and owner approval for production.

## Evidence
Initial Compose profile validation and frontend npm ci / npm run build passed. npm reported seven advisories. Browser regressions assume installed Edge and a preview server. Sandbox blocked subprocesses, reran with approved access.

### M1 practice checkpoint
Baseline Python 47 passed. After M1, 51 passed including concurrent replay and simulated rollouts. Vitest recovery, ESLint, TypeScript build, mocked workspace and actionlint passed. Docker isolated empty and populated 0005 upgrade and idempotent replay passed. Real PostgreSQL/Redis/Celery smoke, landing and Chromium history passed with a TXT upload, two accounts, keyboard and 390/768/1440 overflow checks, plus serious/critical axe checks scoped to quiz. Missing packaging dependency in Redis transport fixed in worker image. Practice keeps original answer-bearing exports. Active exams must use independent DTOs in M4. No remote execution.
