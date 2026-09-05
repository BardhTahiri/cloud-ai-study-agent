# Cloud AI Study Agent

A hybrid study assistant that turns pasted text or uploaded PDFs into summaries, multiple-choice quizzes, study plans, important topics, and prompt-selected PDF figures.

## Architecture

```text
React frontend -> FastAPI backend -> PostgreSQL
                         |
                         +-> Azure agent API -> Redis -> Celery worker -> Groq or Codex
```

The frontend, backend, uploads, and permanent database run locally. Azure hosts only asynchronous AI processing. The backend sends extracted text and image metadata to Azure, then stores completed results in PostgreSQL. It never uploads the PostgreSQL database or PDF image files.

## Project Structure

```text
backend/             FastAPI API, SQLAlchemy models, services, and tests
frontend/            React and TypeScript interface
worker/              Agent API, Celery worker, and LLM integrations
database/migrations/ PostgreSQL schema history
docs/                Architecture and demo documentation
infra/azure/         Azure deployment and architecture files
storage/uploads/     Local uploaded files; ignored by Git
```

## Start the Application

Create the local configuration once:

```powershell
Copy-Item .env.example .env
```

For the deployed Azure agent, set these values in `.env`:

```env
TASK_QUEUE_MODE=cloud
TASK_QUEUE_FALLBACK_LOCAL=false
AGENT_BASE_URL=https://<agent-api-fqdn>
AGENT_API_KEY=<shared agent secret>
```

Start the local application:

```powershell
docker compose up --build
```

Open `http://localhost:5173`. The API is at `http://localhost:8000`, and its health endpoint reports the connected database.

PostgreSQL is exposed at `127.0.0.1:5433` because port `5432` may be used by a native PostgreSQL installation. Containers use `postgres:5432` internally. The default database name is `cloud_ai_study_agent`.

## Run Everything Locally

The optional profile starts Redis, the agent API, and the worker locally:

```powershell
$env:TASK_QUEUE_MODE="cloud"
$env:AGENT_BASE_URL="http://agent-api:8010"
$env:AGENT_API_KEY="local-agent-key"
docker compose --profile local-agent up --build
```

For local Codex use, authenticate the persistent `codex_auth` volume once:

```powershell
docker compose --profile local-agent exec worker codex login --device-auth
docker compose --profile local-agent exec worker codex login status
```

## Agent Providers

Each task selects **Groq Free** or **Codex Subscription** in the UI. The worker keeps both configured, so switching does not require a deployment. Requests from older clients that omit `provider` may still use `LLM_BASE_URL`; an empty value selects the deterministic offline generator.

Configured providers do not silently fall back to offline output. Azure retries temporary failures every five minutes for about 24 hours by default. Results remain in Redis for seven days and are copied to PostgreSQL when the local app reconnects.

PDF figure requests belong in **Learning goal / specifications**, for example: `Include the 3 most important diagrams about scheduling.` Only embedded raster images can be extracted; scanned pages and vector-only drawings may have no extractable figures.

## Development Checks

```powershell
python -m pip install -r backend/requirements-dev.txt
python -m pytest -q
cd frontend
npm install
npm run build
```

See [infra/azure/README.md](infra/azure/README.md) for Azure maintenance and [docs/architecture.md](docs/architecture.md) for the runtime flow.
