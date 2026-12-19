# Cloud AI Study Agent | Codex implementation brief

Work in the current cloud-ai-study-agent checkout as the engineer responsible for implementation, tests and release automation. Edit the actual code. Start with a short baseline and plan, then implement the first working feature in this session. Continue through the milestones in order while the environment permits. A plan, a scaffold or a UI with fake progress is incomplete.

## Product outcome

A student uploads multiple lectures, sets an exam date and available time, completes a diagnostic, receives a realistic daily plan, practises weak topics and sits a timed mock exam. Every study session should answer “What should I work on next, why, and where is it in my lectures?” Make this experience work in Albanian and English. Measure learning from saved attempts. Never display invented mastery percentages or predicted pass probabilities.

## Start in the existing repository

1. Read applicable `AGENTS.md` files, `README.md`, `docs/authentication.md`, `docs/frontend-architecture.md`, `docs/architecture.md`, `infra/azure/README.md`, migrations, Compose, manifests, tests and workflows where present. Inspect Git status, branch, diff and recent history. Preserve user edits, current data and unrelated files. Work locally. Do not reset, auto-merge, force-push or publish changes.
2. Use the checked-out code as authoritative. The revision I reviewed, `c68b084`, already includes account registration, revocable cookie sessions, owner-scoped courses, tasks and images, migration 0005, and a redesigned React workspace. Reuse them. If the checkout differs, reconcile the differences before implementing. Keep legacy unowned records private. Preserve existing packages, exports, pasted text, PDF figures, deep links, drafts and local and hybrid modes.
3. Inspect [Lexora](https://github.com/BardhTahiri/Lexora) as a read-only reference for its [workflows](https://github.com/BardhTahiri/Lexora/tree/7b18feb945e1031b733e2bd37736ef6dfc3ab1a9/.github/workflows), root Dockerfile, Compose initializer, setup script, feature folders and test separation. If unavailable, use the specifications below. Keep this project's Python and TypeScript stack. Never copy Lexora's business logic, environment values, production resources or .NET dependencies.
4. Record the baseline in an isolated Python environment with `python -m pip install -r backend/requirements-dev.txt` and `python -m pytest -q` from the root, then `npm ci` and `npm run build` from `frontend/`. Inspect the existing browser scripts and their host requirements. Document pre-existing failures separately. The reviewed revision passed 47 Python tests and built locally. Recheck your checkout.
5. Maintain a concise `PLANS.md` with milestones, acceptance criteria, status, decisions, commands run, actual results, blockers and next unfinished action. Reuse existing project instructions. Update stale instructions only where needed. Keep changes small enough to review. Finish each feature across storage, API, worker where relevant, UI and tests. Continue after each passing checkpoint without waiting for routine approval.

## Working structure

Keep React, TypeScript, Vite, FastAPI, Pydantic, SQLAlchemy, PostgreSQL, Celery, Redis and Docker Compose. Keep one modular application and the established background processing boundary. No stack rewrite. Move code incrementally as features require it.

| Location | Responsibility |
| --- | --- |
| `backend/app/api/` and `backend/app/schemas/` | Thin authenticated REST routes, validation, response models, consistent errors, OpenAPI and development Swagger |
| `backend/app/domain/` | Pure grading, mastery, scheduling and review policies with an injectable clock |
| `backend/app/services/` | Use cases, authorization, transaction boundaries, commands and queries |
| `backend/app/db/` and infrastructure adapters | Persistence, file storage, provider interfaces and job dispatch |
| `worker/app/` | Queue handling, document processing, retrieval, grounded generation, provider adapters and schema validation |
| Inside `frontend/src/` use `app/`, `features/`, `shared/`, `api/` | Existing shell, feature modules, reusable UI, typed API transport and accessible interaction |
| `database/migrations/`, `scripts/`, `infra/`, `docs/` | Schema history, reproducible setup and checks, hosted configuration, operational documentation |

Keep domain logic independent of HTTP, databases and models. Version the backend/worker contracts and test compatibility with existing saved results. Generate or check TypeScript types against OpenAPI. Use one authoritative migration path, preferably Alembic with a verified baseline for existing SQL history. Test both empty and populated PostgreSQL upgrades. Replace production startup schema edits with an explicit migration job. Keep migration and runtime privileges separate. Preserve data and document recovery before changing schema.

## M1 — Engineering foundation and persistent history

Establish the test harness, Compose checks and GitHub workflow structure early. Then ship the first student-facing improvement.

- Persist a versioned question identity, attempt, selected response, timestamp, result and associated course/topic per student. Use stable IDs instead of question text. Let students resume, review mistakes and start a distinct retry without rewriting history. Derive ownership from the session and grade on the server.
- Make answer submission idempotent under retries and concurrent clicks. Use database constraints. Show saved progress, recent activity and a “Continue studying” action. Handle loading, empty, failed and retry states. Keep personal progress out of browser-only storage.
- Extend isolation to all new resources. Keep secure cookies, enforce origin and CSRF protection on writes, limit expensive requests and preserve logout and session expiry behavior. Exclude answer keys and grading details from active exam responses, exports and client state.
- Prove the feature in a real browser. Student A answers, reloads, signs out, signs in and resumes. A duplicate submission counts once. Student B cannot access A’s private records. Existing study packages remain usable.

## M2 — Course materials, verifiable citations and bilingual support

- Support multiple PDFs per course, batch upload, per-file progress and errors, selection, removal, versioning and duplicate detection scoped to the owner. Maintain the text-input workflow. Validate size, file content and page count. Keep private storage configurable for local disk and hosted object storage. Detect scanned, encrypted or unreadable pages. Offer OCR if supported or flag the limitation clearly.
- Preserve document version, physical PDF page number starting at 1, page text, chunk ID and source offsets. Replace silent character clipping in `worker/app/agents/llm_agent.py` with token-aware processing. Use full context when it fits, otherwise process sections, merge and deduplicate, and track coverage across selected documents. Show omissions. Never decode failed PDFs as raw text.
- Attach validated evidence to generated answers, explanations and summary claims. Resolve cited evidence IDs on the server and open the authorized original PDF at the exact page. Distinguish pasted-text references. Mark insufficient evidence explicitly. Never manufacture a citation. Treat uploaded content as untrusted data.
- Implement `sq` and `en` localization for UI, dates, validation, generation and feedback. Allow output language to differ from source language. Preserve source quotes, formulas, code, ë and ç. Avoid English-only prompt matching for important controls.
- Add a generated multi-document fixture longer than 12,000 characters. Put a unique tested fact on the final page of the second PDF. Prove it reaches the generation input, its citation opens the right page and incorrect, removed or unauthorized references are rejected. Test both languages, including Albanian instructions over English slides.

## M3 — Adaptive plans and spaced repetition

- Collect exam date, time zone, available minutes per day and study days. Give a short diagnostic across course topics. Show “Not assessed” when evidence is missing.
- Implement a small, documented and deterministic mastery policy and a spaced repetition algorithm. Persist review dates, results and plan revisions. Prioritize due reviews and weak topics. Respect daily budgets, time zones, missed days and deadlines. Warn when the requested workload cannot fit. Explain why each activity is scheduled.
- Add a Today view, targeted practice with fresh questions, review queue and topic history. Update future work after an attempt without changing completed sessions. Keep scoring and scheduling reproducible without an AI provider.
- Use a fake clock to test wrong answers, successful reviews, repeated submissions, time-zone boundaries, a missed day and an exam tomorrow. Demonstrate a weak topic returning sooner and a mastered topic receiving a longer interval.

## M4 — Timed exams, previous exams and technical exercises

- Create configurable timed mock exams with a frozen question set, points, topic mix and difficulty. Persist the server deadline, autosave answers, resume after disconnection, reject late edits and finalize exactly once on submission or timeout even with no browser open. Release grades, explanations, topic breakdown and source links only after finalization. Feed results back into the plan.
- Let students mark authorized past papers separately from lecture sources. Extract an editable exam template with section types, question counts, mark distribution, recurring topics and time allocation. Display evidence and uncertainty. Generate original questions from the selected syllabus. Keep this optional when past papers are unavailable.
- Include math rendering and at least one automatically checked numeric question type with explicit units, rounding and tolerances. Include programming tasks with code tracing, output prediction and reviewed explanations. Never execute arbitrary student code in the API or ordinary worker. Any future execution mode needs a separately isolated, resource-limited runner without network or credentials.
- Test a refresh mid-exam, simultaneous submissions, timeout with a closed browser, an early answer-key request, numeric edge cases and a mock exam built from an approved template. Distinguish deterministic marks from AI feedback that requires review.

## M5 — Study groups and shared resources

Implement private groups, roles, expiring invitations, membership removal, explicit sharing per resource and revocation. Keep attempts, personal notes, performance and private source documents private by default. Grant access to a cited page only if its source is also shared. Recheck access on every read and download. Verify sharing, leaving, revocation and access boundaries with multiple accounts.

## M6 — Voice-based oral examinations

Deliver this last, behind a feature flag that defaults off. Implement the complete text-based oral practice flow first. Add explicit microphone consent, transcription, editable transcript, spoken questions, follow-ups, a source-backed rubric and text fallback. Discard raw audio by default. Give students deletion controls. Use provider adapters and deterministic fakes in tests. Keep live speech disabled until configured. Record what was actually verified.

## First beta acceptance test

Treat M1 through M4 as the first beta. Use two synthetic students and an Operating Systems course. With the clock fixed seven days before an exam, give the first student 30 minutes per day, two lecture PDFs and one sample exam. Have them miss a scheduling question, follow the reference into the second PDF, resume on another device, complete the scheduled review and finish a timed mock exam. Assert the changed plan, the persisted score and isolation from the second student. Run this scenario against the actual application services with a deterministic model. Keep a separate, opt-in evaluation for real model quality using reviewed questions and expected source pages. Record unsupported answers, citation accuracy, topic coverage, latency and cost per completed session. Continue with M5 and M6 after the beta checks pass.

## Interface and reliability across milestones

- Preserve the existing visual identity, marketing page and authentication flows. Extend the workspace around Today, Courses, Practice, Exams and Progress while keeping the existing Studio and Library reachable. Make upload and resume actions prominent on phones. Hide infrastructure and model choices in normal student flows. Test keyboard navigation, screen-reader labels, useful errors, reduced motion and responsive layouts at 390, 768 and 1440 pixels.
- Keep provider credentials server-side. In hosted mode use a metered API with per-user quotas, concurrency and token limits, timeouts and cost reporting. Keep personal Codex CLI credentials out of production images and user requests. Provide an explicitly labeled offline demo requiring no API key. Never silently substitute simulated results for a live provider.
- Ensure accepted jobs finish and reach PostgreSQL when the browser is closed. Replace dependence on page polling for durable completion with an authenticated idempotent callback or server-side reconciliation. Keep the Azure AI worker independent of application database credentials. Correlate task and job IDs. Bound retries with backoff for temporary failures, fail permanent configuration errors quickly, and handle duplicate deliveries, cancellation and expired results.
- Keep logs free of student documents, audio, credentials and answers. Add request IDs, readiness and liveness endpoints, job duration, queue delay, error counts and provider usage metrics. Document retention and deletion across storage, queue and database.

## GitHub Actions, local checks and deployment

Match the engineering intent of Lexora's `ci.yml`, `unit-tests.yml`, `codeql.yml` and `live-build.yml`. Add actual deployment automation in `deploy.yml`. Build these incrementally, starting in M1. Use reusable workflows and explicit dependencies for the same commit. A suitable arrangement is `ci.yml` as the entry point for pull requests and pushes to main, calling unit tests, CodeQL and project checks, then calling live build and deployment only for eligible main pushes. Keep stable, visible check names. Avoid duplicate runs.

1. **Unit Tests** — Separate Python backend, worker, and React jobs using pytest, Vitest and React Testing Library. Lock dependencies. Run without real provider, speech or cloud credentials. Include meaningful assertions for business rules, boundaries and failure recovery. Publish coverage and sanitized failure reports.
2. **Project Checks** — Run Ruff lint and format checks, Python type checking, ESLint, TypeScript checks, frontend production build, migration consistency, Docker Compose validation and image builds. Run real isolated PostgreSQL and Redis integration tests with a Celery worker and a deterministic provider. Use Playwright Chromium on Linux against the running app for registration, login, uploads, citations, quiz persistence, adaptive plans, exams and sharing as those features land. Add accessibility checks. Retain useful existing landing and workspace tests, remove installed-Edge assumptions, and distinguish mocked tests from full-stack tests.
3. **CodeQL** — Use the supported official GitHub CodeQL action with separate `python` and `javascript-typescript` analyses and a weekly scan. Use minimal permissions, stable categories and the correct build mode. Detect conflicting default setup, document the switch to advanced setup and required merge rules for serious new findings. Distinguish a completed scan from a clean scan. Keep secrets out of untrusted PR jobs.
4. **Live Build** — After all required checks succeed on the same main SHA, build production targets for the web app and agent services. Use non-root multi-stage containers, pinned versions, a minimal build context and no embedded secrets. Smoke-test the actual images. Tag and record the Git SHA and immutable image digests. Export compressed Docker artifacts with checksums and seven-day retention as in Lexora. Publish tested images to the configured registries only in the trusted release path.
5. **Deploy** — Implement a working release workflow with protected GitHub environments, concurrency control and a deployment enable switch defaulting off until configured. Promote the tested digests to staging, verify health, version, migrations and an end-to-end synthetic study task, then require production approval. Block stale or failed releases. Wait for actual rollout success and run post-deployment checks. Keep the last known-good digests and provide a tested rollback procedure. Disable duplicate provider auto-deploys. Never deploy from pull requests or scheduled scans.

Use Render as the default target for the student web app, following Lexora's hosting approach. Serve the compiled React app and FastAPI on one HTTPS origin with `/api`, SPA fallback, correct port binding, managed PostgreSQL and private persistent file storage. Keep the existing Azure Container Apps agent API, Redis and Celery deployment compatible. The browser talks only to the student API. If worker contracts change, release compatible agent and worker images together before enabling the new client behavior. Use GitHub Container Registry for the Render image and the existing Azure registry for agent images where applicable. Prefer Azure workload identity federation. Provide exact scripts or infrastructure configuration for each target and document provider-specific setup, secrets by name, expected costs, data backups, restore and rollback. Verify current provider documentation before choosing action versions and deployment settings.

Validate the workflow files with actionlint or an equivalent checker and test deployment scripts with simulated success, timeout and failure responses. Use the [GitHub CodeQL configuration guide](https://docs.github.com/en/code-security/reference/code-scanning/workflow-configuration-options), [Render image deployment guide](https://render.com/docs/deploying-an-image) and [Render deployment API](https://api-docs.render.com/reference/create-deploy) as starting points. Verify that excluded branches, skipped jobs and missing approvals cannot accidentally trigger a release.

Implement and locally validate the pipeline now. Treat remote publication, paid provisioning, live database changes and production releases as separate owner-authorized operations. If credentials, Docker or host access are unavailable, continue independent work, run every available check and identify the specific missing verification. Never claim a hosted release from a successful image build.

## Developer experience and definition of done

- Provide a cross-platform setup script that preserves an existing `.env`, generates local-only secrets and optionally seeds synthetic students, lectures and a past paper. Support a clean Docker Compose start with healthy dependencies, a one-shot migration service and an offline demo. Retain existing developer commands or provide a documented migration path.
- Expose reproducible setup, check, test, build, smoke and rollback commands. Include PowerShell examples for Windows and shell equivalents for CI. Keep README, API docs, deployment runbook and `PLANS.md` accurate. Document which checks to require on the main branch and how to configure GitHub environments.
- At each milestone run targeted tests, then all applicable regression and build checks. Inspect the diff and representative screens. Fix failures introduced by the changes. Avoid unrelated rewrites, empty layers, placeholder features and disabled checks.
- End each work session with completed behavior, key files changed, exact commands and results, remaining risks, unverified integrations and the next actionable step. If the execution window ends, leave the project resumable at a tested boundary. On the next run, read `PLANS.md`, verify the current diff and continue from the first unfinished criterion.

Start now. Inspect the checkout, capture the baseline, establish the checks and implement the persistent quiz-history flow end to end. Continue with the next milestones as each is verified.
