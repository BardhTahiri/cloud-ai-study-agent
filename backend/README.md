# Backend

The FastAPI backend owns the permanent application state and local files. It provides course and study-task endpoints, validates uploads, extracts PDF text and figures, dispatches cloud jobs, polls their status, and saves completed packages to PostgreSQL.

It does not call an LLM directly in the normal hybrid deployment. `TASK_QUEUE_MODE=cloud` sends work to `AGENT_BASE_URL`; `TASK_QUEUE_MODE=local` uses a FastAPI background task for development.

Run from the repository root:

```powershell
python -m pip install -r backend/requirements-dev.txt
uvicorn backend.app.main:app --reload
python -m pytest backend/tests -q
```

Configuration is loaded from the ignored `.env` file. Keep database passwords and `AGENT_API_KEY` out of tracked files.
