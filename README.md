# Medora Web

Angular 22 standalone frontend for the Medora hospital emergency platform. Talks to **medora-api** over HTTP + JWT. UI follows MVVM: templates (View), components + signals (ViewModel), API services / models (Model).

## Prerequisites

- Node.js + npm
- **medora-api** running locally on `http://localhost:3000` (see that repo’s README)
- Demo users available after `npm run db:seed:demo` in the API (e.g. `admin@medora.test` / `password-123`)

API base URL is set in `src/app/core/config/api.config.ts` (`http://localhost:3000/api`).

## Quick start

```bash
npm install
npm start
# or: ng serve
```

Open `http://localhost:4200/`. The app reloads on source changes.

```bash
npm run build    # production build → dist/
npm test         # unit tests (Vitest via Angular)
npm run e2e      # Playwright e2e (API must be up)
npm run e2e:ui   # Playwright UI mode
```

## Features and routes

Authenticated pages use a shared **AppShell** (fixed header + footer + main content). Login is outside the shell.

| Route | Feature |
| :--- | :--- |
| `/login` | Authentication |
| `/patients` | Patient list + create (“Nouveau patient”) |
| `/patients/:id` | Patient detail, status, medical record |
| `/dashboard` | Operational overview |
| `/reservations` | Reservation list |
| `/reservations/new`, `/reservations/:id/edit` | Create / edit |
| `/reservations/reminders` | Upcoming reminders |
| `/beds` | Units and bed occupancy (assign / transfer / release) |
| `/interventions` | Operating rooms and surgical board |
| `/icu` | ICU stays board |
| `/pharmacy` | Pharmacy catalog |
| `/pharmacy/alerts` | Low / out-of-stock alerts |
| `/exams`, `/exams/new`, `/exams/:id`, `/exams/:id/edit` | Exam requests |
| `/exams/results` | Results list / follow-up |
| `/users` | User admin (`ADMIN` only, `adminGuard`) |

Default authenticated landing: `/patients`.

## Architecture (MVVM)

```text
View (HTML)
  → ViewModel (standalone component + signals)
    → Model (core services: *ApiService, Auth)
      → HttpClient + auth interceptor
        → medora-api /api/*
```

| Concern | Frontend | Backend |
| :--- | :--- | :--- |
| Business rules | No complex domain logic | Domain + use cases |
| Validation | Form UX | Server Zod (source of truth) |
| Auth | Token storage, interceptor, guards | JWT, scrypt, RBAC |
| Data | Never talks to DB | Prisma / PostgreSQL |
| State | Signals + services | Database |

```text
medora-web/
├── src/app/
│   ├── core/
│   │   ├── config/           # API_BASE_URL
│   │   ├── guards/           # authGuard, adminGuard
│   │   ├── interceptors/     # Bearer token, errors
│   │   ├── models/           # Patient, Reservation, Exam, Bed, …
│   │   └── services/         # *-api.ts, auth, dashboard
│   ├── features/
│   │   ├── auth/pages/login/
│   │   ├── patients/
│   │   ├── reservations/
│   │   ├── beds/
│   │   ├── interventions/
│   │   ├── icu/
│   │   ├── pharmacy/
│   │   ├── exams/
│   │   ├── users/
│   │   └── dashboard/
│   ├── shared/
│   │   ├── layout/           # AppShell, AppHeader, AppFooter
│   │   └── components/       # search-bar, confirm-dialog, empty-state
│   ├── app.config.ts
│   ├── app.routes.ts
│   └── app.ts
├── src/e2e/                  # Playwright specs
├── API_CONTRACT.md           # Shared HTTP contract with the API
├── angular.json
└── package.json
```

### Shell and UX

- One fixed header (brand + nav + logout) and footer for all authenticated screens
- Feature pages focus on content only (no duplicated page chrome)
- Role-aware nav; users admin is ADMIN-only

## Auth flow

1. `POST /api/auth/login` via `Auth` service
2. Token stored client-side; interceptor attaches `Authorization: Bearer …`
3. `authGuard` protects the shell; `adminGuard` protects `/users`
4. Inactive accounts / bad tokens → API `401`; user is sent back to login

Roles: `ADMIN`, `MEDICAL`, `ADMIN_STAFF`, `SUPERVISOR` (same as API).

## API contract

See [`API_CONTRACT.md`](./API_CONTRACT.md) for endpoints, roles, payloads, and error shapes. Keep UI models aligned with that document when the API changes.

## Tests

| Type | Tool | Command |
| :--- | :--- | :--- |
| Unit | Vitest (`ng test`) | `npm test` |
| E2E | Playwright | `npm run e2e` |

E2E specs under `src/e2e/` assume the API at `http://localhost:3000/api` and seeded credentials where needed.

## Related repo

Backend: **medora-api** — migrations, seeds (`db:seed:demo`), and domain rules including patient care sync across beds, exams, ICU, and discharge.
