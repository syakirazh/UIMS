# UIMS Architecture

A modular, TypeScript-first **Next.js App Router** frontend paired with a standalone **Express 5 + PostgreSQL** API server.

## Folder structure

```text
UIMS/
├── shared/                   # Shared TypeScript contract (domain types, constants, business rules)
│   ├── types.ts              # Core entity & API result interfaces
│   ├── constants.ts          # Roles, lifecycle statuses, programmes, faculties
│   ├── workflow.ts           # Pure workflow predicates & validators
│   ├── rules.ts              # Shared domain actions (used by server & demo mode)
│   └── sampleCompanies.ts    # Seed company directory
├── server/                   # Express 5 API server (TypeScript via tsx)
│   ├── index.ts              # Server bootstrap & graceful shutdown
│   ├── app.ts                # Express app factory, middleware & routes
│   ├── db.ts                 # PostgreSQL / PGlite connection pool abstraction
│   ├── schema.sql            # Relational schema
│   ├── records.ts            # Data access / repository helpers
│   ├── requests.ts           # Request parsing & validation
│   ├── view.ts               # Role-scoped DTO projections
│   ├── passwords.ts          # Password hashing (scrypt) & SHA-256 tokens
│   ├── rateLimiter.ts        # In-memory rate limiting (brute-force & spam guard)
│   ├── auditLogger.ts        # DB audit log writer, idle timeout & revoke-all-sessions
│   ├── vcAuth.ts             # Isolated server-side VC login facade + CI fixture provider
│   ├── notifications/
│   │   └── emailDispatcher.ts # Pluggable Resend / dev console email notifications
│   ├── demo.ts               # Demo reset/account management
│   ├── demoRecords.ts        # Local demo seed data
│   └── manage.ts             # CLI management commands
└── src/
    ├── app/                  # Thin Next.js App Router routes (layout, metadata, guards)
    │   ├── layout.tsx        # Root HTML shell, Manrope font, theme bootstrap
    │   ├── providers.tsx     # Client providers (ErrorBoundary, AppProvider, Toast)
    │   ├── globals.css       # USAS design tokens (Navy #012951 + Gold #dd9933), light & dark themes
    │   ├── page.tsx          # Public landing page
    │   ├── login/page.tsx
    │   ├── register/page.tsx
    │   └── app/              # Protected workspace routes by role
    ├── views/                # Role-grouped feature views (public, student, staff, admin, Profile)
    ├── components/           # Feature- & concern-grouped modular UI components
    │   ├── layout/           # AppLayout, LogoLink, RouteGuards
    │   ├── ui/               # Reusable primitives (Primitives, Form, Modal, Toast, Charts, SearchBox, ...)
    │   ├── theme/            # ThemeButton, ThemeCard
    │   ├── demo/             # DemoAccounts, DemoSwitcher, ResetDemoButton
    │   ├── companies/        # CompanyCard, CompanyFormModal
    │   ├── students/         # StudentModal, StudentProgress, ResumeCard, ResumeViewer, InternshipFeedback
    │   └── account/          # AdminDetailsCard, PasswordCard, NotificationBell
    ├── context/              # AppContext + DemoProvider / ServerProvider adapters
    ├── data/                 # Browser demo seed data
    └── lib/                  # Browser utilities (api, helpers, runtimeMode, storage, theme, hooks)
```

## Design tokens (USAS Brand)

Extracted from `themeusas.txt` (`https://www.usas.edu.my/`):
- **Primary Navy**: `#012951` (headings, light-mode primary buttons, deep sidebar `#011326`)
- **Royal Gold**: `#dd9933` / `#ecc31f` (accents, active indicators, dark-mode primary buttons with `#012142` ink for WCAG contrast)
- **Typography**: `Manrope` via `next/font/google`
- **Themes**: Light, Dark, and System (`data-theme` set before first paint via `public/uims-theme-bootstrap.js`)

## Key modularity principles

1. **Single source of truth for rules:** `shared/rules.ts` and `shared/workflow.ts` enforce identical rules on both the Express server and browser demo mode.
2. **Thin routes:** `src/app/**/page.tsx` files only wire role guards and render feature views from `src/views/`.
3. **Concern-grouped components:** UI primitives (`ui/`), app shell (`layout/`), theme (`theme/`), demo tooling (`demo/`), companies (`companies/`), students (`students/`), and account (`account/`) are cleanly separated instead of a flat folder.
4. **Provider adapter pattern:** `AppContext` swaps between `DemoProvider` (IndexedDB/localStorage) and `ServerProvider` (Express API) via `NEXT_PUBLIC_USE_SERVER`.
