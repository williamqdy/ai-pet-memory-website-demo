# AI Pet Memory Website Backend

## Overview

This is the NestJS backend for the AI pet memory website.

The current phase only creates the backend foundation.

## Current Phase

Phase 1 - NestJS Backend Foundation

Implemented in this phase:

- NestJS backend app
- `/api` global prefix
- CORS configuration
- `.env.example`
- Health check endpoint

## Run Locally

From the `backend` folder:

```bash
npm install
npm run start:dev
```

Then open:

```txt
http://localhost:3000/api/health
```

Expected response:

```json
{
  "status": "ok",
  "service": "pet-memory-backend"
}
```

## Not Included Yet

The following are intentionally not included in Phase 1:

- PostgreSQL
- Prisma
- Auth
- JWT
- User table
- Pet table
- Upload
- AI APIs

## Phase 2 - Prisma + PostgreSQL Setup

PostgreSQL is the planned database for the backend, and Prisma is used as the ORM.

Implemented in Phase 2:

- Prisma CLI and Prisma Client
- PostgreSQL datasource configuration
- Initial Prisma schema
- `User` and `Pet` models
- `PrismaService` and `PrismaModule`
- `/api/db/health` database health check endpoint

Run the Phase 2 setup commands from the project root:

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init_user_pet
npm run start:dev
```

Before running the migration, create or update `backend/.env` from `.env.example` and set a valid local PostgreSQL `DATABASE_URL`.

Test URLs:

```txt
http://localhost:3000/api/health
http://localhost:3000/api/db/health
```
