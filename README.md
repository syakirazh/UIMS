# UIMS - USAS Internship Management System

A web application that manages internship placements at Universiti Sultan Azlan Shah (USAS). Students sign in with their USAS Virtual Campus account, browse verified host companies, apply, and track placements. Academic supervisors review applications, place students, and record evaluations. Administrators manage accounts, companies, and resumes.

Built as a Final Year Project. For the module layout and design tokens, see [ARCHITECTURE.md](ARCHITECTURE.md). For release history, see [CHANGELOG.md](CHANGELOG.md).

## Features

**Students**
- Sign in with their USAS matrix number and Virtual Campus password (no separate registration required).
- View read-only profile details synced from Virtual Campus, including course, matrix number, CGPA, and GPA history chart.
- Upload a resume (PDF, under 1 MB) for an administrator to approve.
- Browse host companies with criteria, allowance, intake slots, and ratings.
- Track applications, weekly logbooks, internship status, and supervisor evaluations.

**Lecturers (academic supervisors)**
- Sign in with a 4-digit staff number and UIMS password.
- Review applications from assigned students, place them, and manage internship lifecycle.
- Record academic evaluations and review weekly logbooks.

**Administrators**
- Create and manage student and staff accounts, and assign supervisors.
- Register and edit host companies.
- Review submitted resumes and monitor system-wide placements.

**Everyone**
- Collapsible sidebar navigation with quick jump (`Ctrl+K`), notification bell, language toggle (`EN` / `BM`), and light/dark/system theme switcher.
- Offline fallback page (`public/offline.html`) powered by a custom service worker (`public/uims-service-worker.js`).

## Tech stack

| Part | Technology |
|------|------------|
| Frontend | Next.js 15 (App Router), React 18, TypeScript, Tailwind CSS 4, lucide-react |
| Server | Node.js, Express 5, TypeScript (`tsx`) |
| Database | PostgreSQL (production) / PGlite (local demo DB), Drizzle ORM schema |
| Tests | Vitest, React Testing Library, Playwright config |

Workflow rules live in `shared/rules.ts` and are shared between the Express server and browser demo mode so both stay consistent.

```text
Browser -> Next.js 15 App Router (/api/* rewrite) -> Express 5 API -> PostgreSQL / PGlite
```

## Getting started

Requires Node.js 22.12 or newer.

```bash
npm install
```

### Demo mode (browser only)

Runs with sample data stored in the browser (`NEXT_PUBLIC_USE_SERVER` unset or `false`):

```bash
npm run dev
```

Open `http://localhost:3000`.

### Server mode (local API + Virtual Campus login)

Create `.env.local`:

```env
NEXT_PUBLIC_USE_SERVER=true
```

Start the API server and Next.js in separate terminals:

```bash
npm run server
npm run dev
```

Without a `DATABASE_URL`, the backend creates a local PGlite database in `.uims-database/`.

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start Next.js dev server |
| `npm run server` | Start Express API server in watch mode |
| `npm run server:start` | Start Express API server once |
| `npm run build` | Production build |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm test` | Run Vitest unit and server tests |

## Project structure

```text
src/         Next.js App Router pages, views, modular components, providers, and browser helpers
shared/      TypeScript types, constants, workflow predicates, and shared business rules
server/      Express 5 API, Virtual Campus auth/slip parsers, audit logging, and database layer
public/      Brand SVG marks, icons, theme bootstrap script, offline page, and service worker
tests/       Automated unit and server access tests
```

## Privacy & security

- Student profile details synced from Virtual Campus are read-only in UIMS.
- Exam slip parsing scans only GPA and CGPA values and never stores or logs IC numbers, home addresses, or login passwords.
- Local secrets (`.env.local`), local database files (`.uims-database/`), and private local HTML snapshots are excluded in `.gitignore`.
