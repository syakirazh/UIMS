# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/uims/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** UIMS — USAS Internship Management System
**Generated:** 2026-06-03
**Category:** Analytics Dashboard / Student Job Board
**Direction:** Academic professional (clean, trustworthy, calm)

---

## Global Rules

### Color Palette

| Role | Hex | Token | Usage |
|------|-----|-------|-------|
| Brand (Primary) | `#1F5AA0` | `--color-brand` | Nav, primary buttons, links, focus |
| Brand Dark | `#173D69` | `--color-brand-dark` | Sidebar, headers, hovers |
| Accent (Teal) | `#0F766E` | `--color-accent` | Secondary highlights, staff theming |
| CTA / Positive | `#007A55` | `emerald-700` | Apply, Approve, success states |
| Warning | `#D97706` | `--color-warn` | Pending status, caution |
| Danger | `#DC2626` | `--color-danger` | Reject, errors, destructive |
| Background | `#F6F9FC` | `--color-bg` | App background |
| Surface | `#FFFFFF` | `--color-surface` | Cards, panels, tables |
| Text | `#0F2540` | `--color-text` | Headings, body text (deep navy) |
| Muted Text | `#475569` | `--color-muted` | Secondary text, captions |
| Border | `#E2E8F0` | `--color-border` | Dividers, input borders |

**Color Notes:** Academic blue + trust teal + success green. Professional, high-contrast, calm.

### Typography

- **Font:** Inter for headings and all other text (legible for dense tables, forms, dashboards)
- **Mood:** academic, trustworthy, professional, readable

**CSS Import:**
```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
```

### Spacing Variables

| Token | Value | Usage |
|-------|-------|-------|
| `--space-xs` | `4px` | Tight gaps |
| `--space-sm` | `8px` | Icon gaps, inline spacing |
| `--space-md` | `16px` | Standard padding |
| `--space-lg` | `24px` | Section padding |
| `--space-xl` | `32px` | Large gaps |
| `--space-2xl` | `48px` | Section margins |

### Shadow Depths

| Level | Value | Usage |
|-------|-------|-------|
| `--shadow-sm` | `0 1px 2px rgba(15,37,64,0.06)` | Subtle lift |
| `--shadow-md` | `0 4px 10px rgba(15,37,64,0.08)` | Cards, buttons |
| `--shadow-lg` | `0 12px 24px rgba(15,37,64,0.10)` | Modals, dropdowns |

---

## Component Specs

### Buttons

- **Primary:** `background:#1F5AA0; color:#fff; padding:10px 18px; radius:8px; font-weight:600; transition:200ms`. Hover: darken to `#173D69`.
- **CTA / Positive:** `background:#007A55` (Apply, Approve). Hover: `#006045`.
- **Secondary:** `background:transparent; color:#1F5AA0; border:1.5px solid #CBD5E1`. Hover: `border-color:#1F5AA0; bg:#F1F5F9`.
- **Danger:** `background:transparent; color:#DC2626; border:1.5px solid #FCA5A5`. Hover: `bg:#FEF2F2`.
- Never use scale transforms that shift layout; use color/shadow transitions only.

### Cards / Surfaces

`background:#FFFFFF; border:1px solid #E2E8F0; border-radius:12px; box-shadow:var(--shadow-md)`. Interactive cards add `cursor:pointer` and hover `box-shadow:var(--shadow-lg)`.

### Inputs

`padding:10px 14px; border:1px solid #E2E8F0; border-radius:8px; font-size:15px`. Focus: `border-color:#1F5AA0; outline:none; box-shadow:0 0 0 3px rgba(31,90,160,0.18)`. Always pair with a `<label>`.

### Status Badges (Internship / Application lifecycle)

| Status | Color |
|--------|-------|
| Pending / Applied | Amber `#D97706` on `#FEF3C7` |
| Approved / Active / Ongoing | Brand `#1F5AA0` on `#DBEAFE` |
| Completed | Green `#16A34A` on `#DCFCE7` |
| Rejected / Withdrawn | Red `#DC2626` on `#FEE2E2` |

---

## Style Guidelines

**Style:** Data-Dense Dashboard (inside the app) + welcoming academic landing/auth (public).

**Keywords:** KPI cards, data tables, filterable directory, drill-down detail, grid layout, space-efficient.

**Key Effects:** Row highlighting on hover, hover tooltips, smooth filter animations, skeleton/spinner loading states.

### Page Pattern

- **App shell:** Left sidebar (role-aware nav) + top bar (user, role switch) + content.
- **Public:** Hero > Features > CTA (landing); centered card (login/register).
- **CTA Placement:** Above the fold.

---

## Anti-Patterns (Do NOT Use)

- ❌ Ornate design / no filtering on the directory
- ❌ Emojis as icons — use **Lucide** SVG icons
- ❌ Missing `cursor-pointer` on clickable elements
- ❌ Layout-shifting hover scales
- ❌ Low contrast text (< 4.5:1)
- ❌ Instant state changes (always 150–300ms transitions)
- ❌ Invisible focus states

---

## Pre-Delivery Checklist

- [ ] No emojis as icons (Lucide only)
- [ ] `cursor-pointer` on all clickable elements
- [ ] Hover states with 150–300ms transitions
- [ ] Light mode text contrast ≥ 4.5:1
- [ ] Visible focus states for keyboard nav
- [ ] `prefers-reduced-motion` respected
- [ ] Responsive: 375 / 768 / 1024 / 1440px
- [ ] No content hidden behind fixed navbars
- [ ] No horizontal scroll on mobile
