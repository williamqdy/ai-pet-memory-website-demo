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

## Phase 3 - Auth Registration and Login

Email/password authentication has been added.

Implemented in Phase 3:

- User registration with `POST /api/auth/register`
- User login with `POST /api/auth/login`
- Current user endpoint with `GET /api/auth/me`
- Password hashing with bcrypt
- JWT access token generation
- Passport JWT strategy and JWT AuthGuard
- Global request validation with `class-validator`

Auth environment variables:

```env
JWT_SECRET="replace_this_with_a_strong_secret"
JWT_EXPIRES_IN="7d"
```

Use a strong `JWT_SECRET` in production.

Local test commands:

```bash
cd backend
npm install
npx prisma generate
npm run start:dev
```

PowerShell registration test:

```powershell
$register = Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/auth/register" -ContentType "application/json" -Body '{"email":"test@example.com","password":"password123","name":"Test User"}'
$register
```

PowerShell login test:

```powershell
$login = Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/auth/login" -ContentType "application/json" -Body '{"email":"test@example.com","password":"password123"}'
$login
```

Save token:

```powershell
$token = $login.data.accessToken
```

Test current user:

```powershell
Invoke-RestMethod -Method Get -Uri "http://localhost:3000/api/auth/me" -Headers @{ Authorization = "Bearer $token" }
```

Test protected endpoint without token:

```powershell
Invoke-RestMethod -Method Get -Uri "http://localhost:3000/api/auth/me"
```

This should return 401.

## Phase 4 - Pets Module

PetsModule has been added.

Implemented in Phase 4:

- Logged-in users can create pet profiles.
- Users can list only their own pets.
- Users can read, update, and delete only their own pets.
- Accessing another user's pet returns 404.
- All pet profile endpoints require JWT authentication.
- Pet status supports `living` and `memorial`.
- Pet profiles are stored in PostgreSQL through Prisma.

Pets endpoints:

```txt
POST /api/pets
GET /api/pets
GET /api/pets/:id
PATCH /api/pets/:id
DELETE /api/pets/:id
```

PowerShell verification:

```powershell
$login = Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/auth/login" -ContentType "application/json" -Body '{"email":"test@example.com","password":"password123"}'
$token = $login.data.accessToken
```

If the test user does not exist, register it first:

```powershell
$register = Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/auth/register" -ContentType "application/json" -Body '{"email":"test@example.com","password":"password123","name":"Test User"}'
$token = $register.data.accessToken
```

Create a pet:

```powershell
$pet = Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/pets" -ContentType "application/json" -Headers @{ Authorization = "Bearer $token" } -Body '{"name":"奶糖","species":"cat","breed":"Ragdoll","gender":"female","birthday":"2021-05-01","arrivalDate":"2021-08-01","status":"living","avatarUrl":"https://example.com/avatar.png"}'
$petId = $pet.data.pet.id
```

List pets:

```powershell
Invoke-RestMethod -Method Get -Uri "http://localhost:3000/api/pets" -Headers @{ Authorization = "Bearer $token" }
```

Get one pet:

```powershell
Invoke-RestMethod -Method Get -Uri "http://localhost:3000/api/pets/$petId" -Headers @{ Authorization = "Bearer $token" }
```

Update pet:

```powershell
Invoke-RestMethod -Method Patch -Uri "http://localhost:3000/api/pets/$petId" -ContentType "application/json" -Headers @{ Authorization = "Bearer $token" } -Body '{"name":"奶糖 updated","status":"memorial","memorialDate":"2025-12-01"}'
```

Delete pet:

```powershell
Invoke-RestMethod -Method Delete -Uri "http://localhost:3000/api/pets/$petId" -Headers @{ Authorization = "Bearer $token" }
```

No-token access should return 401:

```powershell
Invoke-RestMethod -Method Get -Uri "http://localhost:3000/api/pets"
```


## Known Security Audit Note

`npm audit --omit=dev` currently reports high severity vulnerabilities through `multer`, which is pulled in by `@nestjs/platform-express`.

This project does not expose upload endpoints yet in Phase 2.

The issue must be resolved before implementing Phase 6 Upload + Image Storage.