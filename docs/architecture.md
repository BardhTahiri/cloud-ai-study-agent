# Architecture

## Runtime Flow

```text
Student browser
  -> local React frontend
  -> local FastAPI backend
  -> local PostgreSQL and upload storage
  -> Azure Container Apps agent API
  -> Azure Managed Redis
  -> Azure Container Apps Celery worker
  -> selected Groq or Codex provider
```

The backend creates a durable local task before dispatching cloud work. The authenticated agent API puts a temporary job in Redis, and the worker generates a schema-validated study package. The backend periodically reconciles accepted jobs with PostgreSQL, in addition to reads initiated by the browser. See [practice and sources](practice.md) and [deployment](release.md).

Only extracted text and an image manifest cross the cloud boundary. Uploaded documents, extracted image binaries, courses, and permanent results stay on the local computer. The worker has no database credentials.

## Reliability

Provider failures are retried through Celery without keeping an HTTP request open. Redis retains completed results for seven days by default, so Azure can finish while the local computer is off. The worker remains at one replica because no Redis autoscaling rule currently exists; the API may scale to zero.

## Provider Selection

The task payload selects `free` or `codex`. Groq uses an OpenAI-compatible HTTP endpoint. Codex runs the CLI with persistent subscription authentication, an ephemeral session, a read-only sandbox, and strict JSON output validation.
