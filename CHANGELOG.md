# Changelog

All notable changes to UIMS (USAS Internship Management System) are documented in this file.

## [0.2.0] - 2026-12-29

### Added
- Migrated frontend from Vite + React Router SPA to **Next.js 15 App Router** with full **TypeScript** across `src/`, `shared/`, and `server/`.
- Added modular feature-grouped components (`layout/`, `ui/`, `theme/`, `demo/`, `companies/`, `students/`, `account/`) and `shared/types.ts`.
- Added USAS brand design system based on Deep Navy (`#012951`), Royal Gold (`#dd9933` / `#ecc31f`), and `Manrope` font across Light, Dark, and System themes.
- Added collapsible SkopSiapa-inspired sidebar navigation with smooth expand/collapse transitions, quick jump (`Ctrl+K`), language toggle (`EN` / `BM`), theme toggle, notification bell, and demo role switcher.
- Added custom offline fallback page (`public/offline.html`), service worker (`public/uims-service-worker.js`), and custom Next.js error/not-found pages.
- Added security and product modules: `src/middleware.ts`, `server/auditLogger.ts`, `server/vcAuth.ts`, `server/vcSlip.ts`, `server/parsers/examSlipParser.ts`, `server/academicHistory.ts`, `server/notifications/emailDispatcher.ts`, Drizzle schema (`server/database/`), `/api/health`, `/api/events` (SSE), `opengraph-image.tsx`, `DeadlineCalendarCard`, `CgpaTrendChart`, `WeeklyLogbookCard`, `PdpaNoticeCard`, and placement letter/report utilities.
- Added `.env.local` support (`NEXT_PUBLIC_USE_SERVER=true`) and updated `.env.server`.
- Added `CHANGELOG.md` and refreshed `README.md` and `ARCHITECTURE.md`.

### Changed
- Redesigned landing page, sign-in view, student progress stepper, and browse filters to a cleaner minimalist layout with smooth enter/exit transitions and responsive mobile spacing.
- Simplified `Login` helper text for Virtual Campus students and staff accounts.
- Made student profiles strictly read-only (synced from USAS Virtual Campus) with a compact, open hairline-divided layout, removing duplicate identity fields, `PageHeader`, `ThemeCard`, and student `PasswordCard`.
- Simplified `ResumeCard` and `PdpaNoticeCard` to open, low-noise sections.
- Fixed sidebar width (`w-64`), separated the `Switch role` button onto its own row with an upward popup, and centered the utility icon row (`justify-center gap-2`).
- Improved `BrandLogo` vertical alignment and added transparent padding to `public/uims-brand-mark.svg` and `public/favicon.svg` so the browser tab icon is balanced.
- Updated offline tab title to `USAS Internship` and bumped service worker cache to `uims-offline-v4`.
- Added timing and progress log events to `refreshStudentResults` in `server/app.ts` to diagnose slow Virtual Campus PDF slip generation.
- Updated `.gitignore` to exclude `.next/`, private local HTML snapshots, and local design notes.

### Fixed
- Resolved all 228 TypeScript diagnostics down to **0 errors** under `npm run typecheck`.
- Fixed `NotificationBell` and `DemoSwitcher` click-outside handling to eliminate horizontal scrollbars and clipping inside the sidebar.
- Fixed `/api/events` SSE reconnect loop in `useRealtimeEvents.ts`.
- Fixed `ThemeButton`, `ThemeCard`, `Modal`, `SearchBox`, `CompanyFormModal`, `AdminDetailsCard`, `Users`, `StaffDashboard`, `MyInternship`, `StudentDashboard`, `DemoProvider`, `ServerProvider`, `api.ts`, `useAppView.ts`, `useEscape.ts`, `useResumeUrl.ts`, and `server/requests.ts` type issues.
