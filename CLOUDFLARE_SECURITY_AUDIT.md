# Cloudflare Security Audit & Fixes

This document records the security hardening, bug fixes, and Cloudflare deployment checklist applied to this fork of **UIMS (USAS Internship Management System)**. It can be used as a reference to apply the same changes upstream.

## Verification Status

| Check | Result |
| --- | --- |
| `npm audit --omit=dev --audit-level=low` | `found 0 vulnerabilities` |
| `npm run typecheck` | `0 errors` |
| `npm test` | `13/13 test files passed (133/133 tests)` |
| Dangerous sink scan (`dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, `Math.random`) | Clean (only `document.write` in `placementLetterGenerator.ts` with full HTML escaping) |
| Hardcoded `http://` scan (`src/`, `server/`, `shared/`, `functions/`) | Clean |

---

## Fixes Applied by File

### 1. Cloudflare Pages Proxy — `functions/api/[[path]].js`
- **Validate required bindings:** Return a structured `500` JSON error if `env.API_ORIGIN` or `env.PROXY_KEY` is missing, instead of sending `X-Proxy-Key: undefined` or calling `fetch("undefined/...")`.
- **HTTPS-only origin:** Validate `new URL(env.API_ORIGIN)` and require `protocol === 'https:'`. Forward requests to `${targetOrigin.origin}${pathname}${search}` so stray paths/credentials in `API_ORIGIN` are stripped.
- **Forward `User-Agent`:** Added `'User-Agent'` to `PASSED_ON` so **Settings → Security → Active devices** displays real browser/OS details behind Cloudflare.
- **Edge CSRF defense-in-depth:** Require `X-UIMS: 1` for `POST` requests at the edge (matching the backend check).
- **Strict `Content-Length` check:** Reject non-integer or oversized (`> 1,100,000` bytes) `Content-Length` headers on `POST` requests.
- **Only send body on `POST`:** Pass `body` and `duplex: 'half'` only when `request.method === 'POST'` (avoids runtime errors on `GET`/`HEAD`).
- **Upstream timeout (except SSE):** Set `AbortSignal.timeout(30_000)` on normal API calls while leaving `/api/events` (SSE) open.
- **Enforce `nosniff`:** Ensure `X-Content-Type-Options: nosniff` is present on proxied responses.

### 2. Cloudflare Pages Headers — `public/_headers`
- **Aligned CSP with Next.js:** Updated `Content-Security-Policy` to allow Next.js inline hydration scripts, inline styles, data-URI fonts, and `blob:` previews (`default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self'; frame-src 'self' blob:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`).
- **Static asset caching:** Added `Cache-Control: public, max-age=31536000, immutable` for `/_next/static/*`.

### 3. Next.js Config — `next.config.mjs`
- **HTTPS upgrade in production:** Added `upgrade-insecure-requests` to production CSP (disabled in dev so `http://localhost:3000` keeps working).

### 4. Backend API — `server/app.ts`
- **Fixed LI intake session auto-tagging:** Previously ran `update applications/internships set session_id = $1 where session_id is null`, which retroactively reassigned archived records. Now compares IDs before and after the transaction and updates **only newly created rows**.
- **Scoped admin read receipts:** `POST /api/messages/read` for `ROLES.ADMIN` now always filters `(peer_user_id = $2 or peer_user_id is null)` when `peerUserId` is omitted, preventing messages addressed to academic supervisors from being marked read.
- **PDF CSP hardening:** `GET /api/files/:id` now sends `"default-src 'none'; frame-ancestors 'self'"` instead of dropping `default-src 'none'`.
- **SSE connection limit:** Capped `/api/events` at `8` concurrent connections per user (`429` above limit).
- **Typing endpoint rate limit:** Added `typingLimit` (`30` events / minute per user) on `POST /api/messages/typing`.
- **Audit logging & `HEAD` support:** Added `audit()` calls for `POST /api/intake-sessions` and `POST /api/intake-sessions/activate`, and allowed `HEAD` alongside `GET` in the `X-UIMS` CSRF check.

### 5. Input Validation — `server/requests.ts`
- **HTTPS-only company websites:** Added `safeWebsite()` so `company.website` accepts only empty strings or valid `https://` URLs (blocks `javascript:` and `data:` XSS URLs).

### 6. Virtual Campus Integration — `server/vcAuth.ts` & `server/vcSlip.ts`
- **Campus NAT lockout fix:** Raised `ipFailureLimiter` from `12` to `120` failures per 30 minutes (shared campus IPs), while keeping per-matrix lockout strict at `5` per 30 minutes.
- **Redirect protection:** Added `redirect: 'manual'` on all outbound VC portal and exam slip `fetch` calls.
- **PDF memory guard:** Added `MAX_SLIP_PDF_BYTES = 5 MB` check before and after buffering exam slip PDFs.

### 7. Outbound Email — `server/notifications/emailDispatcher.ts`
- **Request timeout:** Added `signal: AbortSignal.timeout(10_000)` to the Resend API `fetch`.
- **PDPA log hygiene:** Removed raw recipient email address from `[email:dev]` console logs.

### 8. Shared Workflow Rules — `shared/rules.ts`
- **Logbook resubmission fix:** Allowed students to resubmit a week whose status is `needs_revision` (preserves `logbook_id`, resets status to `submitted`, and notifies the supervisor).
- **Logbook review state guard:** Required `entry.status === 'submitted'` before a supervisor can approve or request revision.
- **Stable evaluation ID:** Preserved existing `evaluation_id` when updating an industry evaluation.

### 9. Database Schema — `server/schema.sql`
- **Single active session constraint:** Added partial unique index `intake_sessions_single_active` on `intake_sessions (is_active) where is_active = true`.
- **Session lookup indexes:** Added `sessions_user` (`user_id`) and `sessions_expires_at` (`expires_at`).

### 10. Placement Letter Generator — `src/lib/placementLetterGenerator.ts`
- **Popup bug fix:** Replaced `window.open('', '_blank', 'noopener,noreferrer')` (which returns `null` in modern browsers) with `window.open('', '_blank')` followed by `popup.opener = null`.
- **Complete HTML escaping:** Added single-quote escaping (`&#39;`) in `escapeHtml()`.

### 11. Auth Redirect Guard — `src/components/layout/RouteGuards.tsx`
- **Backslash guard:** Added `!from.includes('\\')` to the `?from=` validation check alongside `/app` prefix and `!from.startsWith('//')`.

### 12. Production Deployment — `package.json` & `deploy/uims.service`
- **Production `tsx` availability:** Moved `tsx` from `devDependencies` to `dependencies` so `npm ci --omit=dev` in `deploy/setup-server.sh` still installs the runner used by `uims.service`.
- **Outbound network access:** Removed `IPAddressDeny=any` / `IPAddressAllow=localhost` from `deploy/uims.service` so the server can reach Virtual Campus and email APIs over HTTPS (inbound traffic remains restricted by `HOST=127.0.0.1` and `ufw`).

---

## Cloudflare Dashboard Checklist (Manual Settings)

These controls live outside source code and should be verified in the Cloudflare Dashboard:

1. **SSL/TLS mode:** Set to **Full (strict)**.
2. **Edge Certificates:** Enable **Always Use HTTPS** and **Automatic HTTPS Rewrites**.
3. **WAF Rate Limiting:** Add rate limiting rules on `/api/login` and `/api/messages`.
4. **Environment Variables / Secrets:** Set `API_ORIGIN` (`https://...`) and `PROXY_KEY` (as an encrypted secret) in the Cloudflare Pages project.
5. **Secrets hygiene:** Never place real credentials in `.env.production`, `.env.server`, or commit `pgsrc-vcusas/` / `.uims-database/`.

---

## Additional UI/UX, SEO & Translation Updates

### SEO
- **`src/app/layout.tsx`**: Added `metadataBase`, `title.template`, `keywords`, `canonical`, **Open Graph**, **Twitter Card**, `robots`, and `<JsonLd />`.
- **`src/components/seo/JsonLd.tsx`**: Added XSS-safe Schema.org JSON-LD (`WebApplication` + `CollegeOrUniversity` for USAS).
- **`src/app/robots.ts`**: Generated `/robots.txt` allowing `/` and `/login`, disallowing `/app/` and `/api/`.
- **`src/app/sitemap.ts`**: Generated `/sitemap.xml` for public routes (`/` and `/login`).

### UI/UX & Branding
- **`src/components/ui/BrandLogo.tsx`**: Removed `USAS Internships` subtitle and aligned the `UIMS` wordmark cleanly with the briefcase mark.
- **`src/components/ui/LoadingScreen.tsx`**: Added solid USAS prime navy square (`bg-[#012951]`, `48×48`) behind the brand mark.
- **`src/components/layout/RouteGuards.tsx`**: Simplified sign-out loading state to `Signing out...` and added backslash guard (`!from.includes('\\')`) on `?from=` redirects.
- **`src/views/public/Login.tsx`**: Made `Sign in` button compact (`h-9 text-xs`) and added dev-only **Quick demo** buttons (`Student`, `Supervisor`, `Coordinator`).
- **`src/components/students/CgpaTrendChart.tsx`**: Increased `padLeft` (`44`) and added horizontal inner plot padding so the first data point never collides with Y-axis labels.
- **`src/views/student/StudentDashboard.tsx`**, **`StudentProgress.tsx`**, **`DeadlineCalendarCard.tsx`**: Redesigned to flat, minimalist, sentence-case headings (no `uppercase` or `·` separators) and limited `Suggested companies` to 3 items so both columns align.
- **`src/views/student/Applications.tsx`**: Compact minimalist cards with left-bordered motivation quotes and clean footer actions.
- **`src/views/student/MyInternship.tsx`**: Redesigned into a single cohesive card with horizontal placement header strip, clean tabs (`Logbook`, `Evaluation`, `Your review`), and a compact `size="sm"` modal for adding weekly logbook entries.
- **`src/components/companies/CompanyCard.tsx`**: Compact inline `CompanyMark` layout matching the Coordinator view.
- **`src/views/student/CompanyView.tsx`**: Unified left card with inline KPI strip, 2-column criteria + skills layout, and compact sticky right sidebar including `Intern ratings` with equal-height alignment (`lg:items-stretch`).
- **`src/views/staff/StaffDashboard.tsx`** & **`MyStudents.tsx`**: Tightened name/program spacing, removed redundant `Profile` button, and made student rows directly clickable to open `StudentModal`.

### Bilingual Translation (EN ↔ BM)
- **`src/lib/translations.ts`**: Added 70+ EN/BM keys covering `StudentDashboard`, `DeadlineCalendarCard`, `Applications`, and `MyInternship`.

### Pre-PR Safety Checklist
- Verify `pgsrc-vcusas/` (`login.txt`, `slipexam.txt`, `studentinfo.txt`), `.uims-database/`, `themeusas.txt`, and `.env.local` do **not** appear in `git status` or the GitHub **Files changed** tab.
- In production, keep `NEXT_PUBLIC_SHOW_DEMO` unset so quick demo buttons remain hidden.
- Before running `npm run build` locally on Windows, stop `next dev` first so `.next/` is not locked.
