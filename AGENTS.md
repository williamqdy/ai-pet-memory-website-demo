# AGENTS

> **Current roadmap authority (2026-08):** `docs/ROADMAP.md` is the single
> source of truth for Phase numbering, scope, and product direction. If it
> conflicts with this historical document, `docs/ROADMAP.md` takes precedence.
> Diary has been removed from the product: do not implement, restore, route to,
> or add navigation for Diary. Real business data must use the backend API and
> PostgreSQL rather than browser storage.

## 1. Project Identity

This is a React + Vite + TypeScript + Tailwind CSS front-end demo for an AI pet memory website.

Product name in UI:

- AI宠物记忆空间

The demo supports two states:

- 陪伴中
- 纪念中

This is a front-end demo only.

Do not add backend, database, real authentication, payment system, or external APIs unless explicitly requested.

---

## 2. Required Reading Before Major Changes

Before implementing or modifying pages, read:

1. docs/ROADMAP.md
2. docs/PROGRESS.md
3. AGENTS.md
4. PRODUCT_SPEC.md and DESIGN_MAP.md when relevant to the requested page
5. DESIGN_SYSTEM.md for UI, interaction, and component consistency

`TASKS.md` is a historical front-end checklist. Its Phase numbering and any
Diary or localStorage business-data instructions must not be used for current
development.

Use design images in:

public/images/design-reference/

as visual references.

Before making any UI changes, read DESIGN_SYSTEM.md and preserve the existing
interaction system. Reuse the established theme colors, card styles, date
picker, button feedback, popover behavior, and page navigation patterns. Do not
introduce inconsistent one-off UI patterns unless explicitly requested.

---

## 3. Commands

Use these commands:

    npm install
    npm run dev
    npm run build

Before finishing a task, always run:

    npm run build

If build fails, fix the issue before completing the task.

---

## 4. Technical Stack

Use:

- React
- Vite
- TypeScript
- Tailwind CSS
- localStorage

Do not add heavy dependencies unless necessary.

Acceptable lightweight libraries:

- react-router-dom
- lucide-react

Avoid:

- backend frameworks
- database clients
- authentication SDKs
- payment SDKs
- unnecessary UI kits
- complex animation libraries

---

## 5. Folder Structure

Use this structure:

    src/
    ├── components/
    ├── pages/
    ├── data/
    ├── types/
    ├── utils/
    ├── App.tsx
    ├── main.tsx
    └── index.css

Recommended components:

    components/
    ├── AppHeader.tsx
    ├── MainLayout.tsx
    ├── MainNav.tsx
    ├── StateSwitch.tsx
    ├── Card.tsx
    ├── Drawer.tsx
    ├── Modal.tsx
    ├── UploadBox.tsx
    ├── EmptyState.tsx
    ├── TimelineCard.tsx
    ├── PhotoCard.tsx
    ├── DiaryCard.tsx
    ├── GrowthRecordCard.tsx
    └── CategoryChip.tsx

Recommended pages:

    pages/
    ├── Login.tsx
    ├── Register.tsx
    ├── CreatePet.tsx
    ├── Home.tsx
    ├── Timeline.tsx
    ├── Album.tsx
    ├── Diary.tsx
    └── GrowthRecords.tsx

---

## 6. Visual Style Rules

The product should feel:

- soft
- warm
- healing
- emotional
- cartoon-like
- spacious
- card-based

Avoid:

- dense admin dashboard style
- cold medical system style
- sharp enterprise UI
- too many hard borders
- overly technical language

---

## 7. Theme Rules

### 7.1 陪伴中

Use:

- warm orange
- cream background
- light yellow
- soft field and flower atmosphere

Content style:

- daily companionship
- activity
- food
- mood
- birthday countdown
- growth tips
- latest memories

### 7.2 纪念中

Use:

- lavender purple
- soft white
- star / rainbow / flower atmosphere

Content style:

- memory
- longing
- emotional writing
- precious moments
- past records

Do not use cold archive wording.

---

## 8. Global Layout Rules

After pet creation, all main pages must share:

- same header structure
- same navigation position
- same state switch position
- same page width logic
- same rounded outer container feeling
- same general spacing system

The navigation contains:

- 首页
- 时间线
- 相册
- 日记
- 成长记录

Active nav item changes by page.

Active color changes by pet state:

- orange for 陪伴中
- purple for 纪念中

---

## 9. State Switch Rules

The state switch controls:

- theme color
- page background
- title style
- content modules
- button copy
- category labels
- drawer style

State must persist across pages.

Use localStorage key:

    petMemory:status

Allowed values:

    active
    memorial

---

## 10. Strict Drawer Rule

This is critical.

All right-side drawers must overlay the original page.

The original page must never be:

- pushed
- resized
- compressed
- shifted left
- narrowed
- reflowed

Do not place drawers inside the main flex layout.

Use fixed positioning.

Expected CSS logic:

    .overlay {
      position: fixed;
      inset: 0;
      z-index: 40;
    }

    .drawer {
      position: fixed;
      top: 0;
      right: 0;
      height: 100vh;
      width: 30vw;
      z-index: 50;
    }

Drawer width can be adjusted between:

- 30vw
- 35vw

The overlay should darken the full page.

The drawer should appear above the overlay.

---

## 11. Modal Rule

Create Pet confirmation uses a centered modal.

Modal behavior:

- dark overlay
- modal centered
- original page inactive
- no layout shift

Use modal for create confirmation only.

Use drawer for:

- add timeline
- add photo
- add growth record

---

## 12. Data Persistence Rules

Use localStorage only.

Recommended keys:

- petMemory:user
- petMemory:pet
- petMemory:status
- petMemory:timelineEvents
- petMemory:albumPhotos
- petMemory:diaryEntries
- petMemory:growthRecords

Use mock data on first load.

User-created data should be saved locally.

No backend required.

---

## 13. Page Implementation Rules

### 13.1 Login / Register

Login and register are demo-only.

Do not build real authentication.

Login button can route to Create Pet or Home depending on whether pet profile exists.

Register button can route to Create Pet.

### 13.2 Create Pet

Must support:

- 陪伴中
- 纪念中

When state is 陪伴中, show 到家日期.

When state is 纪念中, show 离世日期.

Clicking 确认创建 opens confirmation modal.

Final confirmation saves pet profile.

### 13.3 Home

陪伴中 home includes:

- 今日心情
- 今日饮食
- 今日活动
- 重要日子
- 成长小贴士
- 最新回忆

纪念中 home includes:

- emotional card
- 重要日子
- 珍贵瞬间

纪念中 home must not show:

- 今日饮食
- 今日活动
- 成长小贴士
- 最新回忆

### 13.4 Timeline

Timeline must support both states.

陪伴中 copy should feel daily and lively.

纪念中 copy should feel calm and memorial.

Add Timeline drawer must use the strict drawer rule.

### 13.5 Album

Album title:

- 珍贵瞬间

Add Photo drawer must use the strict drawer rule.

Photo grid should be visually dominant.

Do not add unnecessary category tabs.

### 13.6 Diary

Diary supports:

- empty state
- record state

Diary cards can contain:

- date
- weekday
- time
- text
- optional image

Do not add too many predefined options.

Diary should feel user-written.

### 13.7 Growth Records

Growth records support both states.

陪伴中 button:

- 添加记录

纪念中 button:

- 补充生前记录

Growth drawer must use the strict drawer rule.

---

## 14. Code Style

Use:

- React functional components
- TypeScript types
- reusable components
- small files
- clear props

Avoid:

- putting all page code in one file
- hardcoding repeated UI when components can be reused
- mixing unrelated page logic
- adding unnecessary global CSS

---

## 15. Review Checklist

Before finishing each task, check:

1. Does npm run build pass?
2. Does the app still run with npm run dev?
3. Did navigation alignment remain consistent?
4. Did state switch alignment remain consistent?
5. Does 陪伴中 theme stay orange?
6. Does 纪念中 theme stay purple?
7. Do drawers overlay instead of pushing the page?
8. Does create modal appear centered?
9. Does localStorage persistence still work?
10. Did the task avoid unrelated redesign?

---

## 16. Git Practice

After each completed phase:

    git status
    git add .
    git commit -m "Meaningful commit message"

Suggested commit messages:

- Initial project setup
- Add login and register pages
- Add create pet flow
- Add shared app layout
- Add home page
- Add timeline page
- Add timeline drawer
- Add album page
- Add album drawer
- Add diary page
- Add growth records page
- Add growth records drawer
- Add localStorage persistence
- Polish visual consistency
- Add README and deployment notes

---

## 17. Do Not Do These

Do not:

- add backend
- add real database
- add real authentication
- add payment
- add complex user system
- redesign the visual style
- change the main navigation structure
- compress original pages when drawers open
- add unrelated features
- turn the product into a medical dashboard
- make memorial mode visually cold or gloomy

---

## 18. Backend Project Context

This is an AI pet memory website.

The existing front-end is a React + TypeScript + Vite demo.

The backend will be built with:

- NestJS
- TypeScript
- PostgreSQL
- Prisma
- JWT authentication

The product supports two pet states:

- living
- memorial

## 19. Backend Development Rules

1. Do not rewrite the existing front-end.
2. Do not redesign the product UI.
3. Do not remove existing front-end pages.
4. Do not modify files inside `src` unless a later phase explicitly asks for front-end API integration.
5. Keep backend code inside the `backend` folder.
6. Do not add Prisma or PostgreSQL in Phase 1.
7. Do not implement Auth in Phase 1.
8. Do not create User or Pet database tables in Phase 1.
9. Do not connect real AI APIs in early phases.
10. Do not commit real `.env` files.
11. Use `.env.example` to document required environment variables.
12. Keep each phase small and verifiable.

## 20. Planned Backend Modules

Later phases may add:

- AuthModule
- UsersModule
- PetsModule
- UploadsModule
- TimelineModule
- AlbumModule
- DiaryModule
- GrowthRecordsModule
- AiModule

Do not implement these modules until their corresponding phase.


# Multi-Agent Development Workflow

## Purpose

This repository uses a parent agent with four specialized subagents:

* `architect`: inspects the existing architecture and prepares an implementation plan.
* `implementer`: modifies production code according to the approved plan.
* `tester`: adds and runs automated tests.
* `reviewer`: performs the final code, security, database, and regression review.

The parent agent is responsible for coordinating the complete workflow, resolving non-destructive technical decisions, and deciding whether a Phase is ready for acceptance.

## Project Context

This project is an AI pet memory website.

Technology stack:

* Frontend: React, TypeScript, Vite
* Backend: NestJS, TypeScript
* Database: PostgreSQL
* ORM: Prisma
* Authentication: JWT
* Local file storage: backend uploads directory
* Development environment: Windows PowerShell

Project directories:

* Frontend source: `src/`
* Frontend static assets: `public/`
* Backend root: `backend/`
* Backend source: `backend/src/`
* Prisma schema: `backend/prisma/schema.prisma`
* Prisma migrations: `backend/prisma/migrations/`
* Local uploads: `backend/uploads/`
* Project documentation: `docs/`

Local services:

* Frontend: `http://localhost:5173`
* Backend API: `http://localhost:3000`
* PostgreSQL: `127.0.0.1:5432`

## Core Development Rules

1. Read the existing project files before making changes.
2. Preserve the current frontend layout, visual design, routes, and interaction patterns.
3. Do not redesign existing pages unless the current task explicitly requires a design change.
4. Do not remove existing demo functionality.
5. Follow the existing project structure and naming conventions.
6. Prefer small, focused changes over broad rewrites.
7. Do not introduce a new library when the existing stack can already solve the problem.
8. Do not modify unrelated files.
9. Do not hide errors by weakening validation, removing tests, or suppressing TypeScript errors.
10. Do not mark a Phase as completed when required tests are still failing.

## Database and Prisma Safety Rules

1. Never run `prisma migrate reset`.
2. Never run destructive SQL commands such as `DROP DATABASE`, `DROP TABLE`, or unapproved bulk deletion.
3. Do not delete existing migrations.
4. Do not rewrite previously applied migration files.
5. Do not delete existing development data.
6. Prefer additive Prisma schema changes.
7. Stop before applying a migration that may cause data loss.
8. Every new relation must define clear ownership and deletion behavior.
9. Add indexes for fields frequently used in filtering, ownership checks, ordering, and relation queries.
10. Do not create duplicate indexes when an equivalent unique constraint or index already exists.
11. Run `prisma format` and `prisma validate` after changing the Prisma schema.
12. Inspect migration SQL before treating a migration as safe.

## Authentication and Data Ownership Rules

1. All protected API routes must require valid authentication.
2. User-owned data must always be scoped to the authenticated user.
3. A request containing a `petId` must verify that the pet belongs to the authenticated user.
4. Timeline events, album photos, diary entries, growth records, uploads, and other pet resources must not be accessible across users.
5. A resource ID alone is not sufficient authorization.
6. Update and delete operations must verify both resource ownership and pet ownership.
7. Do not expose password hashes, internal storage paths, JWT secrets, or sensitive database fields in API responses.
8. Include unauthorized and cross-user access cases in automated tests.

## File Upload Rules

1. Validate file type and file size on the backend.
2. Do not trust the filename supplied by the client.
3. Use generated storage keys or safe generated filenames.
4. Prevent path traversal.
5. Upload records must belong to the authenticated user.
6. Pet-related uploads must verify pet ownership.
7. Do not commit files from `backend/uploads/`.
8. Do not silently delete local files when database deletion behavior has not been defined.
9. Report possible orphaned file or orphaned database-record risks.
10. Production cloud storage migration must not be started without explicit approval.

## Git and Sensitive File Rules

Never commit:

* `.env`
* `backend/.env`
* secrets or API keys
* JWT secrets
* database passwords
* `node_modules/`
* generated local uploads
* temporary test files
* local database dumps
* IDE-specific temporary files

Before creating a checkpoint commit:

1. Run `git status`.
2. Review the changed-file list.
3. Confirm that no sensitive or generated files are staged.
4. Use a Phase-specific commit message.
5. Do not push to a remote repository unless explicitly requested.

## Agent Permissions

### Architect

The `architect` agent is read-only.

It may:

* inspect project files;
* inspect the Prisma schema;
* trace frontend and backend code paths;
* identify dependencies and risks;
* prepare an implementation plan;
* identify missing requirements;
* recommend indexes, relations, validation, and tests.

It must not:

* edit files;
* create migrations;
* modify the database;
* run destructive commands;
* implement production code.

### Implementer

The `implementer` agent is the primary production-code editor.

It may:

* modify Prisma schema;
* create safe additive migrations;
* modify NestJS modules, controllers, services, DTOs, and guards;
* modify frontend API integration;
* add focused production code;
* add required tests;
* run relevant validation and build commands.

It must:

* follow the architect's approved plan;
* implement only the current Phase;
* preserve existing UI behavior;
* report every changed file;
* report all executed commands;
* report unresolved risks.

It must stop when:

* migration data loss is possible;
* destructive database operations appear necessary;
* a product decision cannot be inferred from existing requirements;
* external credentials are required;
* a paid or production service is required;
* the requested change conflicts with the current architecture.

### Tester

The `tester` agent may modify:

* test files;
* test fixtures;
* mocks;
* test configuration;
* minimal test-support utilities.

It must verify:

* successful API behavior;
* request validation;
* unauthenticated access;
* unauthorized cross-user access;
* incorrect pet ownership;
* missing resources;
* duplicate submission behavior where relevant;
* persistence after refetch or refresh where relevant;
* Prisma schema validity;
* frontend and backend builds;
* regressions in existing functionality.

The tester must not:

* remove or weaken failing assertions merely to make tests pass;
* rewrite unrelated production code;
* reset the development database;
* delete existing data;
* approve a Phase while required tests fail.

If a production-code defect is found, the tester must report it to the parent agent and request that the implementer fix it.

### Reviewer

The `reviewer` agent is read-only.

It must review the complete Phase diff and prioritize:

1. functional defects;
2. authentication failures;
3. authorization and data-isolation failures;
4. incorrect pet ownership checks;
5. unsafe Prisma migrations;
6. missing foreign keys, constraints, or indexes;
7. duplicate records or duplicate requests;
8. upload-security problems;
9. orphaned records or files;
10. frontend and backend contract mismatches;
11. missing error handling;
12. missing tests;
13. regression risks.

Every reviewer finding must include:

* severity;
* affected file;
* affected function, class, component, or schema model;
* concrete failure scenario;
* recommended fix;
* whether the issue blocks Phase acceptance.

Pure formatting preferences should not block acceptance unless they indicate a correctness or maintainability problem.

## Required Phase Workflow

For every development Phase, the parent agent must follow this order.

### Step 1: Inspect Current State

The parent agent must inspect:

* current Git branch;
* `git status`;
* current Prisma schema;
* current migrations;
* relevant frontend files;
* relevant backend files;
* `docs/PROGRESS.md`;
* the current Phase requirements.

Uncommitted user changes must not be overwritten.

### Step 2: Architect Review

Spawn the `architect` agent.

The architect must return:

* current implementation summary;
* affected files;
* database model changes;
* API changes;
* frontend integration changes;
* authentication and ownership requirements;
* required indexes;
* migration risks;
* test plan;
* unresolved assumptions.

The parent agent must review the architect report before implementation begins.

### Step 3: Implementation

Spawn the `implementer` agent only after the architecture plan is accepted.

The implementer must:

* implement only the current Phase;
* avoid unrelated refactoring;
* run focused validation;
* summarize changed files;
* summarize executed commands;
* identify any unresolved issue.

Only one production-code-writing agent may run at a time.

### Step 4: Automated Testing

After implementation, spawn the `tester` agent.

The tester must:

* inspect the actual implementation;
* add missing tests;
* run all relevant checks;
* record exact commands and results;
* report failures with likely root causes.

A failed required test blocks Phase completion.

### Step 5: Code Review

After testing, spawn the `reviewer` agent.

The reviewer must inspect:

* the complete Git diff;
* Prisma changes;
* migration SQL;
* backend authorization;
* frontend and backend contracts;
* test coverage;
* regression risks.

### Step 6: Fix Blocking Issues

If the tester or reviewer reports a blocking issue:

1. Send the exact findings to the `implementer`.
2. Allow the implementer to make focused fixes.
3. Run the tester again.
4. Run the reviewer again when the fix affects production logic, authentication, database behavior, uploads, or API contracts.
5. Repeat until required checks pass or a genuine stop condition is reached.

### Step 7: Complete the Phase

A Phase may be marked complete only when:

* implementation requirements are satisfied;
* Prisma validation passes;
* relevant builds pass;
* required tests pass;
* no blocking reviewer finding remains;
* no unresolved data-loss risk remains;
* no sensitive file is staged.

After acceptance:

1. Update `docs/PROGRESS.md`.
2. Record implemented functionality.
3. Record migrations created.
4. Record tests added.
5. Record commands executed.
6. Record known non-blocking issues.
7. Create a Phase-specific Git checkpoint commit only when permitted.
8. Do not automatically begin deployment work.

## Concurrency Rules

1. Multiple read-only agents may inspect the repository in parallel.
2. Only one workspace-write agent may modify production code at any time.
3. Do not allow two agents to modify `schema.prisma` simultaneously.
4. Do not allow two agents to create Prisma migrations simultaneously.
5. Do not assign dependent business modules to parallel production-code agents.
6. The tester may edit tests only after the implementer has finished the main implementation.
7. The reviewer must review the final combined diff, not an outdated intermediate state.

## Required Verification Commands

Run commands from the correct directory.

### Frontend

From the project root:

```
npm run build
```

Run the following commands when scripts are available:

```
npm run lint
npm test
```

### Backend

From `backend/`:

```
npx prisma format
npx prisma validate
npx prisma migrate status
npm run build
npm test
```

Run the following when configured:

```
npm run lint
npm run test:e2e
```

Do not invent missing scripts. Inspect `package.json` first and use the scripts that actually exist.

## PowerShell Rules

The development environment uses Windows PowerShell.

1. Use PowerShell-compatible commands.
2. Do not assume Bash-only syntax.
3. Do not use `rm -rf`, `export`, `grep`, `sed`, or Unix path assumptions unless running inside a confirmed WSL environment.
4. Use Windows-compatible paths when an absolute path is necessary.
5. Prefer repository-relative paths in code and documentation.
6. Do not hardcode the user's local absolute project path into application code.

## Stop Conditions

Stop the automated workflow and return control to the user when any of the following occurs:

* a destructive migration may be required;
* existing data may be lost;
* existing migrations appear inconsistent;
* the database cannot be reached;
* required credentials are missing;
* an external paid service is required;
* a cloud database or cloud storage account is required;
* production deployment is about to begin;
* domain, DNS, CORS production configuration, or production secrets are required;
* an existing user change would need to be overwritten;
* the requested product behavior is genuinely ambiguous;
* required tests cannot run because of an unresolved environment problem.

When stopping, report:

* the exact blocker;
* the affected Phase;
* what has already been completed;
* what remains unchanged;
* the safest next action.

## Phase Scope Control

Complete one Phase at a time unless the parent task explicitly authorizes a Phase range.

For the first multi-agent trial:

* execute only the specified Phase;
* do not automatically continue to the next Phase;
* verify that all four agents performed their assigned roles;
* leave a clear acceptance report for manual product verification.

The parent agent must not claim successful completion solely because code was generated. Completion requires verified behavior and passing required checks.

