# UIMS — USAS Internship Management System

A web application that manages internship placements at Universiti Sultan Azlan Shah (USAS). Students find host companies and apply. Academic supervisors review the applications, place students and evaluate them. Administrators manage accounts, companies and resumes.

Built as a Final Year Project. The full report summary, requirements, data model and design notes are in [UIMS.md](UIMS.md).

**Live website:** https://uims-usas.pages.dev

## Features

**Students**
- Register with a USAS student email and matrix number (`I` or `D` followed by 8 digits), and sign in with the matrix number.
- Upload a resume (PDF, under 1 MB) for an administrator to approve.
- Browse host companies with their criteria, allowance, intake slots and ratings.
- Apply once they have an approved resume and an academic supervisor, then track each application.
- See their internship and their supervisor's evaluation, and review the company afterwards.

**Lecturers (academic supervisors)**
- Sign in with a 4-digit staff number.
- Take students under supervision and review their applications.
- Place a student at a company, which creates the internship record and closes their other applications.
- Start, complete or cancel internships, and record evaluations.

**Administrators**
- Create student and lecturer accounts, and assign supervisors.
- Register and edit host companies.
- Approve resumes or ask for changes.
- Follow every placement on a dashboard.

**Everyone**
- Switch between a light and a dark theme on any page, or let it follow the device.

The rules are enforced on the server. For example, a full company can't take another intern, a student can have only one active internship, and a password may not contain the person's matrix or staff number.

## Tech stack

| Part | Technology |
|------|------------|
| Website | React 18, Vite 6, Tailwind CSS 4, React Router 7, lucide-react |
| Server | Node.js, Express 5 |
| Database | PostgreSQL |
| Tests | Vitest, React Testing Library, PGlite for the server tests |
| Hosting | Cloudflare Pages for the website, a Linux server with Caddy for the API |

The workflow rules live in `shared/rules.js` and are used by both the server and the stand-alone demo, so the two always agree.

```
Browser ──► Cloudflare Pages (website files, /api passed on) ──► Express server ──► PostgreSQL
```

## Getting started

You need Node.js 22.12 or newer.

```bash
npm install
```

**Demo mode** (no server, sample data kept in the browser):

```bash
npm run dev
```

Then open http://localhost:5173.

**With the server** (two terminals):

```bash
npm run server
npm run dev:server
```

Without a `DATABASE_URL`, the server keeps a small local test database with the demo accounts in `.uims-database/`. Delete that folder to start again.

## Demo accounts (local only)

These exist only in demo mode and in the local test database, not on the live website. The password for all of them is `uims2026`. In demo mode, the login page has buttons for them, and "Switch role" in the top bar moves between them.

| Signs in with | Who | Role |
|---------------|-----|------|
| `I21200001` | Aisyah Binti Karim | Student on an internship |
| `I23200041` | Hafiz Bin Omar | New student, no resume yet |
| `0001` | Dr. Rahman Hashim | Lecturer with students to place |
| `0002` | Ms. Farah Aziz | Lecturer with interns to evaluate |
| `admin` | System Administrator | Administrator |

## Tests

```bash
npm test
```

The tests cover the workflow rules, every page for each role, the website with the server switched on, and the real server over real requests with a test database.

## Project structure

```
src/         The website: pages per role, components, and the server and demo providers
shared/      Workflow rules, constants and sample companies, used by the website and the server
server/      Express app, request checks, database schema and management commands
functions/   Cloudflare function that passes /api requests to the server
deploy/      Server set-up and hardening scripts, and the service definition
tests/       Automated tests
```

## Deployment

Publishing the website and setting up the server are described in the "Publishing" part of [UIMS.md](UIMS.md) (Appendix A). The server's address and the key between Cloudflare and the server are kept as settings there and on the server. They are not in this repository.
