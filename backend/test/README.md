# Backend E2E tests

The Growth Records E2E suite starts the real `AppModule`, uses the configured
`DATABASE_URL`, and exercises registration, JWT authentication, Pets, and
Growth Records over HTTP. Run it from `backend/` with:

```powershell
npm run test:e2e:growth-records
```

Each run generates unique email addresses, names, and request IDs. It records
only the two User IDs it created, then deletes those exact users in `afterAll`.
Database foreign-key cascades remove only their related Pets and Growth Records.
The suite never resets a database, deletes by broad predicates, or touches
unrelated development data. A reachable migrated PostgreSQL database and a
valid `DATABASE_URL` are required.
