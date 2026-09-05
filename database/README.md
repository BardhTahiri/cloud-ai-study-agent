# Database

PostgreSQL 16 is the application database. Docker Compose publishes it on host port `5433` and stores data in the named `postgres_data` volume.

```text
Host:     127.0.0.1
Port:     5433
Database: cloud_ai_study_agent
```

Use the `POSTGRES_USER` and `POSTGRES_PASSWORD` values from your ignored `.env` file when registering the server in pgAdmin. Inside Docker, the backend connects to `postgres:5432`.

The main tables are:

- `courses`: course metadata.
- `study_tasks`: source text, status, specifications, provider, and generated JSON result.
- `study_assets`: metadata for locally extracted PDF figures.

SQLAlchemy creates missing tables during backend startup. PostgreSQL schema changes are documented in `database/migrations/`. SQLite remains available only as a lightweight test and development fallback.

Start only the database with:

```powershell
docker compose up -d postgres
docker compose ps postgres
```

Do not delete the `postgres_data` volume unless the database is intentionally being reset.
