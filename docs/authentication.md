# Accounts and private study workspaces

The public welcome page lives at `/`. `/register` creates an account and signs it in; `/login` restores an existing account. Successful authentication opens `/workspace`. Reloading restores the session, expiry returns to sign-in, and sign-out revokes the session in the database.

## Running locally

Start the backend with `uvicorn backend.app.main:app --reload` and the frontend with `npm run dev` from `frontend/`. Use `http://localhost:5173` with `http://localhost:8000/api` (the default API URL). Keep the hostname consistent: mixing localhost and 127.0.0.1 prevents same-site cookies from working. When changing the frontend origin, set backend `FRONTEND_URL` accordingly. Frontend `VITE_API_BASE_URL` is a build-time setting.

## Database upgrade

The explicit PostgreSQL migration service creates account, session and attempt tables and adds nullable `owner_id` columns to existing courses and study tasks. The original authentication migration is `database/migrations/0005_add_authentication.sql`; take your normal database backup before applying schema updates.

Run python -m backend.app.db.migrate against a backed-up PostgreSQL database before starting the API. Compose runs this as a one-shot job. See [the runbook](release.md).

Existing records remain intact and unowned. They are intentionally not exposed to any newly registered account. To recover a legacy workspace, an administrator must explicitly assign its courses and tasks to the intended user after checking ownership. No first-signup takeover or automatic claim is implemented.

## Authentication behavior

- Passwords use PBKDF2-HMAC-SHA256, 600,000 iterations and individual random salts. Password length is 12 to 128 characters.
- Sessions use 256-bit random tokens, stored only as SHA-256 hashes in the database. The browser receives an HttpOnly, SameSite=Lax cookie with a seven-day lifetime. Logout deletes the session; expired sessions are rejected server-side.
- All course, task, upload, delete and extracted-image endpoints require authentication and enforce ownership. User data is filtered before cloud task synchronization.
- Unsafe requests with an Origin header must match the configured frontend or a development origin. Origin-less writes require X-Study-Request set to 1. Credentials are included in frontend requests.
- Registration and login share a database-backed budget of 30 attempts per client IP in 15 minutes. The limiter does not trust arbitrary forwarding headers. Configure trusted proxy handling at the server boundary when deploying behind a proxy, and apply an edge rate limit for stronger concurrency protection.

## Deployment

Set `APP_ENV=production` to enable Secure cookies and serve both frontend and backend over HTTPS on the same site (for example, same-origin `/api`, or same-site subdomains). Set `FRONTEND_URL` to the exact browser origin and `VITE_API_BASE_URL` to the API URL before building. Unrelated cross-site frontend/API domains are not supported by the Lax cookie policy. SPA hosting must fall back to index.html for `/login`, `/register`, and `/workspace`; the existing nginx configuration does this.

Email verification, password reset delivery, social sign-in and MFA are not included. There are no simulated buttons for those features.

## Validation

`python -m pytest -q` covers existing generation and upload behavior plus real registration/login/logout, password hashing, cookie flags, session expiry/revocation, ownership isolation, invalid input, cross-origin rejection and rate limiting.
