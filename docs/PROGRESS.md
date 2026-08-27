# Phase 8 — Album backend integration

Status: ready for manual acceptance (2026-07-14). No commit or push was created.

## Implemented

- Added authenticated, pet-scoped Album API endpoints for list, detail, create, update, and delete.
- Added a normalized `AlbumPhoto` model linked one-to-one to an existing `UploadedFile`.
- Connected the existing Album UI to the backend without changing its grid, drawer, modal, themes, carousel, or example-photo fallback.
- Added idempotent client request handling and retained upload IDs so failed Album creation can be retried without a second upload.
- Added ownership, validation, duplicate-upload, date-ordering, and CRUD test coverage.

## Migration

- `20260714103000_add_album_photos`
- Additive only: creates `AlbumPhoto`, its unique/index constraints, and foreign keys. No prior migration was changed and no data was removed.

## Verification

- `npx.cmd prisma format` — passed
- `npx.cmd prisma generate` — passed
- `npx.cmd prisma validate` — passed
- `npx.cmd prisma migrate deploy` — passed
- `npx.cmd prisma migrate status` — database up to date; four migrations found
- Root `npm.cmd run lint` and `npm.cmd run build` — passed
- Backend `npm.cmd run lint` and `npm.cmd run build` — passed
- Backend `npm.cmd test -- --runInBand` — 25 tests passed
- Backend `npm.cmd run test:e2e -- --runInBand` — 17 tests passed
- `git diff --check` — passed

## Known non-blocking risks

- An upload that succeeds before Album record creation later fails is intentionally retained for retry; if abandoned, it can be an orphaned UploadFile/physical file.
- Album deletion removes only the AlbumPhoto record. It intentionally retains the UploadFile and physical file because reference-counted cleanup has not been designed.
- Local static upload URLs remain public under the existing Phase 6 serving convention; authenticated Album endpoints still enforce record ownership.

# Phase 9 — Growth Records backend integration

Status: ready for manual acceptance (2026-07-14). No commit or push was created.

## Implemented

- Added authenticated Growth Records CRUD API endpoints and pet/user ownership checks.
- Added the `GrowthRecord` Prisma model with User and Pet relations, date-only fields, safe foreign keys, indexes, and idempotent create support.
- Connected the existing Growth Records page to backend persistence without redesigning its themes, cards, drawer, filters, edit flow, or delete flow.
- Removed Growth Records demo seeding and localStorage as the page data source.
- Added real AppModule E2E coverage for registration, login, JWTs, Pets, Prisma, PostgreSQL, Growth Records CRUD, date handling, ownership, and targeted cleanup.

## Migration

- `20260714140000_add_growth_records`
- Additive only: creates `GrowthRecord`, its indexes, and User/Pet foreign keys. No prior migration was changed and no data was removed.

## Verification

- Prisma format, validate, and migration status passed; five migrations are applied.
- Root and backend build/lint passed.
- Backend unit tests: 6 suites / 25 tests passed.
- Growth Records E2E: 1 suite / 6 tests passed.
- Full backend E2E: 4 suites / 23 tests passed.
- Real E2E uses unique users and targeted cleanup only; no database reset was used.
