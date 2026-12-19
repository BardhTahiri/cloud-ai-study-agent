# Release and recovery

## Local checks on Windows and Linux

Use Python 3.12 and Node 22.22+ with Docker Compose v2. Commands below run from the repository root in PowerShell or bash. Activate .venv first. The check stack creates a random Compose project, generates throwaway credentials, binds 127.0.0.1:4179, starts isolated PostgreSQL and Redis and removes only its own volumes. Keep the port free. It never uses a hosted model.

```
python -m pip install -r backend/requirements-dev.txt
python -m pytest -q
ruff check backend worker scripts
ruff format --check backend/app/domain backend/app/services/quiz_service.py backend/app/services/reconcile.py backend/app/api/routes/quizzes.py backend/app/schemas/quiz.py backend/app/db/migrate.py backend/tests/test_quiz.py scripts backend/app/api/routes/materials.py backend/app/services/material_service.py backend/app/schemas/materials.py backend/tests/test_materials.py worker/app/processors/sections.py
mypy --ignore-missing-imports --explicit-package-bases backend/app worker/app
python -m scripts.openapi
cd frontend
npm ci
npm run contract
npm run lint
npm test -- --coverage
npm run build
npx playwright install chromium
npm run test:workspace
cd ..
docker compose --profile local-agent config -q
docker build -t study-qa-web:local .
docker build -f worker/Dockerfile.production -t study-qa-agent:local .
python scripts/check_stack.py --browser
```

Review any generated TypeScript changes and include them with their API changes. CI checks the diff. The workspace regression uses fixtures. The stack exercises real registration and cookie sessions, both upload paths, server grading, replay, account isolation, document links, desktop and mobile layouts and scoped axe checks. The demo generator is deterministic. Live quality and cost require separate evaluation.

## Repository settings before any release

Keep DEPLOY_ENABLED unset or false until an owner authorizes publication and deployment. Do not set it on a fork. Enable Advanced setup in Code Security settings. Check for and disable a conflicting CodeQL default setup first. Require Project Checks, both Python suites, React and both CodeQL language checks on main. Protect main against direct pushes and require review of workflow edits. Configure a code scanning merge rule to block new high and critical findings. Successful analysis only confirms a scan completed. Weekly analysis has no release dependency.

Pre-create release, staging and production environments restricted to main. Require reviewers on production, disallow self-approval and bypass, and restrict environment edits. The YAML cannot configure repository protection. A missing protected environment must be treated as a blocker. Use separate Azure OIDC identities scoped to each repository environment. Set AZURE_CLIENT_ID, AZURE_TENANT_ID and AZURE_SUBSCRIPTION_ID for each. Set ACR in release to the registry name. Grant registry push to release and scoped Container Apps update to the two deployment identities. Enable package write for the trusted job. The web image goes to ghcr.io/<owner>/<repository>/web and the shared worker/API image to <ACR>.azurecr.io/cloud-ai-agent.

Staging and production each require variables AZURE_GROUP, AZURE_WORKER, AZURE_API, WEB_ORIGIN (HTTPS, no trailing slash), RENDER_SERVICE_ID and secrets RENDER_API_KEY, MIGRATION_DATABASE_URL, SMOKE_EMAIL and SMOKE_PASSWORD. Use separate pre-created synthetic users, databases, disks, queues and apps. The runner must have network access to the migration endpoint. Keep that endpoint private using a trusted network runner if appropriate. Disable provider auto-deploys and competing deploy hooks.

## Services

Use an image-backed Render web service with GHCR pull credentials for the same repository as the deploy URL. Configure health path /ready and a private persistent disk mounted at /app/storage writable by UID 10001. Set APP_ENV=production, FRONTEND_URL to WEB_ORIGIN, DATABASE_URL to the restricted PostgreSQL runtime URL, LOCAL_STORAGE_PATH=/app/storage/uploads, TASK_QUEUE_MODE=cloud, TASK_QUEUE_FALLBACK_LOCAL=false, AGENT_BASE_URL to the authenticated Azure agent HTTPS origin and AGENT_API_KEY as a secret. Render provides PORT. The web image contains React and serves SPA routes and /api on one origin.

For each Azure environment configure single-revision mode and managed registry pull. Use worker/Dockerfile.production for both apps. The API defaults to port 8010. Set the internal worker command to celery -A worker.app.celery_app:celery_app worker --concurrency=1 --loglevel=WARNING and keep one worker available. Set REDIS_URL on both as a TLS secret, AGENT_API_KEY on the API, FREE_LLM_BASE_URL, FREE_LLM_MODEL and FREE_LLM_API_KEY on the worker. Set LLM_FALLBACK_TO_OFFLINE=false. Do not attach legacy subscription credentials. Roll out worker then API before web. The production UI excludes the personal CLI option. Verify provider limits and billing before enabling paid requests.

Cost drivers include always-on worker compute, managed Redis, PostgreSQL, web service, disk, registry storage, logs, data transfer and provider tokens per section. Price against the chosen regions, retention, capacity and model before authorizing resources. No price or hosted capacity was verified.

## Database and rollback

Before upgrading, pause writes and take a managed snapshot plus a private backup of the matching file volume. Rehearse pg_dump -Fc and pg_restore --exit-on-error into an empty isolated database using credentials supplied by the environment. Check row counts, unowned records, sample authorized PDF reads and login before cutover. The migration owner needs DDL rights. Grant the runtime role schema usage, SELECT on schema_history and SELECT, INSERT, UPDATE, DELETE on application tables, including future tables via ALTER DEFAULT PRIVILEGES for the migration owner. Production does not require role creation by the application. The local initializer can create study_runtime on a dedicated development cluster.

The trusted main workflow rebuilds its SHA after all checks, runs an isolated synthetic task, archives the tested images and checksums for seven days and publishes only with the enable switch. Verify the last successful verified-production-<sha> artifact and registry retention. Keep those digests available. On failure stop promotion. With owner approval and the same protected environment variables, authenticate Azure and GHCR, set RELEASE_SHA, WEB_IMAGE and AGENT_IMAGE to the three lines of the previous verified.txt, then run `python scripts/deploy.py --rollback`. This skips forward migrations and runs smoke checks. Only use a schema-compatible release. For incompatible data changes restore both backups to isolated replacements and verify before any owner-authorized cutover. Do not drop history tables to roll back code.

Operator references include [CodeQL configuration](https://docs.github.com/en/code-security/reference/code-scanning/workflow-configuration-options), [Render image deployment](https://render.com/docs/deploying-an-image), [Render deploy API](https://api-docs.render.com/reference/create-deploy) and [Azure Container Apps CLI](https://learn.microsoft.com/en-us/cli/azure/containerapp).
