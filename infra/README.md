# Infrastructure

The production-style setup is deliberately hybrid:

- Local: React frontend, FastAPI backend, PostgreSQL, and uploaded files.
- Azure: Container Registry, agent API, Celery worker, Managed Redis, Codex authentication storage, and logs.

The normal command starts only local application services and points the backend at Azure through `.env`:

```powershell
docker compose up --build
```

To simulate the Azure side locally, include the optional profile:

```powershell
docker compose --profile local-agent up --build
```

The worker alone receives provider credentials. The API is protected with `AGENT_API_KEY`, and neither cloud container receives PostgreSQL credentials or local PDF files.

See `infra/azure/README.md` for the live resource inventory, image deployment, health checks, and cost controls.
