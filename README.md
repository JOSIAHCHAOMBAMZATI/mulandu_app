# Mulandu Court Management System

A Node.js/Express API with PostgreSQL for managing court case records.

## Requirements
- Node.js 20 or later
- PostgreSQL 14 or later
- npm

## Local setup
1. Install dependencies: `npm install`
2. Create a PostgreSQL database named `mulandu`.
3. Copy `.env.example` to `.env` and set your local database connection and a random JWT secret (at least 32 characters).
4. Apply the database schema: `psql -d mulandu -f backend/database/schema.sql`
5. Start the API: `npm run dev`

The API listens on port 5000 by default.

## Verify
- `GET http://localhost:5000/api/health` — process health
- `POST http://localhost:5000/api/auth/register` — create a clerk account
- `POST http://localhost:5000/api/auth/login` — obtain a bearer token
- `GET http://localhost:5000/api/cases` — list the signed-in user's cases
- `POST http://localhost:5000/api/cases` — create a case

Case routes require `Authorization: Bearer <token>`. Each account can only read and modify its own cases.

Registration creates a standard clerk account. Privileged roles must be assigned by a trusted administrator directly through a controlled administrative process; never accept a role from public registration input.

## Tests
Run `npm test`. The automated tests cover the health and root endpoints and do not require a running PostgreSQL server.

## Security notes
- Never commit `.env` or real credentials.
- Use HTTPS in deployment and set a strong, unique JWT secret.
- Restrict `CORS_ORIGIN` to the trusted frontend origin.
- Back up the PostgreSQL database and apply appropriate access controls before storing real court records.
- This starter is an application foundation, not a production legal-records compliance certification.
