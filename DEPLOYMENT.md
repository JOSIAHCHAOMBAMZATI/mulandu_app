# Mulandu Release 1: local and online setup

## Local setup (Windows 10/11)

### Option A — Docker Desktop (recommended)
1. Install Docker Desktop and ensure its WSL 2 backend is enabled.
2. Copy `.env.example` to `.env` in the repository root.
3. Replace `JWT_SECRET` with a unique random value of at least 32 characters. Replace the local PostgreSQL password too if you change the compose default.
4. Open PowerShell in the repository root.
5. Run `docker compose up --build`.
6. Open http://localhost:5000. Check http://localhost:5000/api/health.

The database volume is named `mulandu_pgdata`; it persists when containers stop. Do not use the default local password outside a disposable development environment.

### Option B — Node.js and PostgreSQL installed directly
1. Install Node.js 20+ and PostgreSQL 14+.
2. Create a database named `mulandu`.
3. Copy `.env.example` to `.env` and configure `DATABASE_URL`, `JWT_SECRET`, and `PORT=5000`.
4. Run `npm install`.
5. Run `npm start`.
6. Open http://localhost:5000.

The API creates missing tables from `backend/database/schema.sql` at startup. Keep schema changes reviewed and backed up.

## Online deployment (Render + managed PostgreSQL)

1. Create a managed PostgreSQL database with a provider such as Neon. Use its pooled or direct connection string as recommended by that provider.
2. In the Render dashboard, create a new Blueprint from this GitHub repository and select branch `fix/mulandu-runnable-mvp`.
3. Render reads `render.yaml`. Set the `DATABASE_URL` environment variable to the managed database connection string when prompted.
4. Keep the generated `JWT_SECRET` private. Do not paste it into source files or commit it.
5. Deploy and wait for the service health check at `/api/health` to pass.
6. Open the deployed service URL and test account registration, sign-in, case creation, update and deletion with non-sensitive test records.

The included Render service uses a free web-service plan as a demonstration starting point. Free hosting can sleep or have resource/availability limits; use a suitable paid plan and managed database for dependable service. A managed database may incur charges and must be configured separately.

## API smoke tests

- `GET /api/health` — health check
- `POST /api/auth/register` — JSON: `{"full_name":"Test User","email":"test@example.com","password":"a-long-test-password"}`
- `POST /api/auth/login` — JSON: `{"email":"test@example.com","password":"a-long-test-password"}`
- `GET /api/auth/me` — requires `Authorization: Bearer <token>`
- `GET /api/cases` — requires a bearer token
- `POST /api/cases` — requires a bearer token and JSON containing `title`, `case_type`, and `court`

## Verification

Run `npm test` for automated API health tests. Then test the full browser flow against a real local or hosted PostgreSQL database. CI passing does not prove that a live database, hosting account, DNS, TLS, backups, or production permissions are configured.

## Security and data protection

- The original project archive contained embedded credentials. Rotate any database password, JWT signing secret, or other credential that was ever stored in that archive. Deleting the archive from the current branch does not remove it from Git history or previous clones.
- Do not upload real court records until access controls, backups, retention rules, audit logging, TLS, and applicable Malawi data-protection/legal requirements have been reviewed.
- Release 1 limits each account to its own cases. It does not yet implement court-wide role administration, case assignment, document storage, audit trails, or multi-user court workflows.
- Use only fictional test records during initial verification.
