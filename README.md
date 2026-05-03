# Video Calling App (Next.js 16 + Electron + PostgreSQL)

This project now uses PostgreSQL for authentication data and stores user signup records in a real database.

## Prerequisites

- Node.js `20.9+`
- Docker Desktop (or Docker Engine + Compose plugin)

## Environment

Copy `.env.example` to `.env.local` and update values for your environment:

```bash
cp .env.example .env.local
```

Required:

- `AUTH_TOKEN_SECRET`
- `DATABASE_URL`
- `NEXT_PUBLIC_STREAM_API_KEY`
- `STREAM_SECRET_KEY`

## Database (Docker)

Start PostgreSQL:

```bash
npm run db:up
```

View logs:

```bash
npm run db:logs
```

Stop PostgreSQL:

```bash
npm run db:down
```

## Migrations

Run DB migrations after PostgreSQL is up:

```bash
npm run db:migrate
```

Migrations are in `db/migrations` and are tracked in `schema_migrations`.

## Run the App

```bash
npm run dev
```

This starts:

- Next.js app server
- Electron shell

## Auth Backend Notes

- Signup writes users to PostgreSQL `users` table.
- Login reads users from PostgreSQL and verifies password hash.
- Session token is stored in an `httpOnly` cookie.
- DB connections are managed by a shared Postgres pool.

## Stream Video + Chat

- Protected route: `/video-call/[id]`
- Token endpoint: `POST /api/stream/token` (requires auth cookie)
- Features enabled in-room:
  - Stream video call
  - Stream room chat
  - Screen sharing via Stream call controls

## Graceful Shutdown

The backend DB pool listens for `SIGINT`, `SIGTERM`, and `beforeExit`, and closes PostgreSQL connections cleanly before process exit.

## Quality Checks

```bash
npm run lint
npx tsc --noEmit
```
