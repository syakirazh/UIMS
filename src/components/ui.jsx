import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import { cn, initials, avatarColor, APPLICATION_STATUS_META, INTERNSHIP_STATUS_META, RESUME_STATUS_META } from '../lib/helpers'
import { usePageTitle } from '../lib/usePageTitle'

// ---- Brand logo ----------------------------------------------------------
// The briefcase is one shape with the two book pages cut out of it.
const CASE = 'M36 54H164A26 26 0 0 1 190 80V160A26 26 0 0 1 164 186H36A26 26 0 0 1 10 160V80A26 26 0 0 1 36 54Z'
const HANDLE = 'M66 60V42A18 18 0 0 1 84 24H116A18 18 0 0 1 134 42V60'
const LEFT_PAGE = 'M95 96C78 82 56 80 36 86V152C56 146 78 148 95 162Z'
const RIGHT_PAGE = 'M105 96C122 82 144 80 164 86V152C144 146 122 148 105 162Z'
// "UIMS" in Plus Jakarta Sans, drawn as a shape so the font isn't needed.
const WORDMARK = 'M36.2 81.2Q27.4 81.2 20.5 77.5Q13.6 73.8 9.65 67.35Q5.7 60.9 5.7 52.7V5.5H21.2V51.7Q21.2 56.1 23.15 59.65Q25.1 63.2 28.5 65.2Q31.9 67.2 36.2 67.2Q40.6 67.2 43.95 65.2Q47.3 63.2 49.25 59.65Q51.2 56.1 51.2 51.7V5.5H66.7V52.7Q66.7 60.9 62.75 67.35Q58.8 73.8 51.9 77.5Q45 81.2 36.2 81.2ZM76 80V5.5H91.5V80ZM101.7 80V5.5H116.7L144.6 42.5H137.6L164.7 5.5H179.7V80H164.2V22.6L170.4 24L141.7 61H139.7L112 24L117.2 22.6V80ZM217 81.2Q210 81.2 203.85 78.65Q197.7 76.1 193.25 71.4Q188.8 66.7 186.6 60.3L199.3 54.6Q202.1 60.7 207.05 64.2Q212 67.7 218 67.7Q221.2 67.7 223.5 66.7Q225.8 65.7 227.1 63.95Q228.4 62.2 228.4 59.8Q228.4 57.2 226.8 55.35Q225.2 53.5 221.8 52.4L207.2 47.6Q198.3 44.7 193.8 39.35Q189.3 34 189.3 26.5Q189.3 19.9 192.55 14.9Q195.8 9.9 201.65 7.1Q207.5 4.3 215.1 4.3Q221.8 4.3 227.5 6.6Q233.2 8.9 237.35 13.1Q241.5 17.3 243.6 23.2L231 28.9Q228.9 23.7 224.7 20.75Q220.5 17.8 215.1 17.8Q212 17.8 209.6 18.8Q207.2 19.8 205.9 21.65Q204.6 23.5 204.6 25.9Q204.6 28.5 206.3 30.45Q208 32.4 211.4 33.5L225.7 38.1Q234.7 41 239.15 46.2Q243.6 51.4 243.6 58.9Q243.6 65.4 240.2 70.45Q236.8 75.5 230.85 78.35Q224.9 81.2 217 81.2Z'

// variant: 'light' on dark backgrounds (yellow and white), 'dark' on light ones (navy and yellow;
// in the dark theme those are dark too, so it looks like 'light' there).
export function Logo({ variant = 'light', showText = true, className }) {
  const light = variant === 'light'
  const markColor = light ? '#FFE607' : 'var(--logo-mark)'
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg width="37" height="35" viewBox="6 12 188 178" className="shrink-0" aria-hidden="true">
        <path d={HANDLE} fill="none" stroke={markColor} strokeWidth="16" />
        <path d={CASE + LEFT_PAGE + RIGHT_PAGE} fill={markColor} fillRule="evenodd" />
        {!light && <path d={LEFT_PAGE} fill="var(--logo-left-page)" />}
        {!light && <path d={RIGHT_PAGE} fill="var(--logo-right-page)" />}
      </svg>
      {showText && (
        <span className="leading-none">
          <svg width="49" height="16" viewBox="5 4 239 78" className="block" aria-hidden="true">
            <path d={WORDMARK} fill={light ? '#ffffff' : 'var(--logo-text)'} />
          </svg>
          <span data-tagline className={cn('mt-1 block text-[10px] font-medium uppercase tracking-wider', light ? 'text-brand-200' : 'text-muted')}>
            USAS Internships
          </span>
        </span>
      )}
    </span>
  )
}

// ---- Avatar --------------------------------------------------------------
export function Avatar({ name, size = 40, className }) {
  return (
    <span
      className={cn('inline-flex items-center justify-center rounded-full font-semibold text-white shrink-0', className)}
      style={{ width: size, height: size, background: avatarColor(name), fontSize: size * 0.38 }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}

// ---- Company logo mark (rounded square with tinted initials) -------------
export function CompanyMark({ name = '', size = 44, rounded = 'rounded-lg' }) {
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center font-semibold company-mark', rounded)}
      style={{ width: size, height: size, '--mark': avatarColor(name), fontSize: size * 0.36 }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}

// ---- Badges --------------------------------------------------------------
export function Badge({ children, className, dot }) {
  return (
    <span className={cn('badge', className)}>
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dot)} />}
      {children}
    </span>
  )
}

const STATUS_META = { application: APPLICATION_STATUS_META, internship: INTERNSHIP_STATUS_META, resume: RESUME_STATUS_META }

export function StatusBadge({ status, kind = 'application' }) {
  const meta = STATUS_META[kind][status]
  if (!meta) return null
  return (
    <Badge className={meta.badge} dot={meta.dot}>
      {meta.label}
    </Badge>
  )
}

export function SkillTag({ children }) {
  return (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
      {children}
    </span>
  )
}

// ---- Rating stars (display or interactive) -------------------------------
export function RatingStars({ value = 0, max = 5, size = 16, onChange, label, className }) {
  const interactive = typeof onChange === 'function'
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} role={interactive ? 'radiogroup' : undefined} aria-label={label}>
      {Array.from({ length: max }).map((_, i) => {
        const filled = i < Math.round(value)
        const star = (
          <Star
            size={size}
            className={cn(filled ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200')}
          />
        )
        return interactive ? (
          <button
            key={i}
            type="button"
            onClick={() => onChange(i + 1)}
            data-input // counts as typed work in a Modal
            className="cursor-pointer rounded p-0.5 transition-transform duration-150 hover:scale-110"
            aria-label={`${i + 1} star${i === 0 ? '' : 's'}`}
            aria-checked={Math.round(value) === i + 1}
            role="radio"
          >
            {star}
          </button>
        ) : (
          <span key={i}>{star}</span>
        )
      })}
    </span>
  )
}

// ---- Stat / KPI card -----------------------------------------------------
// With `to`, the whole card is a link
export function StatCard({ icon: Icon, label, value, sub, accent = 'brand', to }) {
  const accents = {
    brand: 'bg-brand-50 text-brand-700',
    teal: 'bg-teal-50 text-teal-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    violet: 'bg-violet-50 text-violet-700',
    rose: 'bg-rose-50 text-rose-700',
  }
  const body = (
    <>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted">{label}</p>
        {Icon && (
          <span className={cn('inline-flex h-9 w-9 items-center justify-center rounded-lg', accents[accent])}>
            <Icon size={18} />
          </span>
        )}
      </div>
      <p className="mt-3 font-display text-3xl font-bold text-ink">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </>
  )
  return to ? <Link to={to} className="card-interactive block p-5">{body}</Link> : <div className="card p-5">{body}</div>
}

// ---- Section header ------------------------------------------------------
// `tabTitle` names the browser tab when it should differ from the heading
export function PageHeader({ title, tabTitle = title, subtitle, children, icon: Icon }) {
  usePageTitle(tabTitle)
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="mt-0.5 hidden h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 sm:inline-flex">
            <Icon size={20} />
          </span>
        )}
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-[26px]">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

// ---- Empty state ---------------------------------------------------------
export function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      {Icon && (
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <Icon size={26} />
        </span>
      )}
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      {message && <p className="max-w-sm text-sm text-muted">{message}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

// ---- Small key/value row -------------------------------------------------
export function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      {Icon && <Icon size={16} className="shrink-0 text-slate-400" />}
      <span className="text-muted">{label}</span>
      <span className="ml-auto font-medium text-ink">{value}</span>
    </div>
  )
}

// ---- Spinner -------------------------------------------------------------
export function Spinner({ size = 18, className }) {
  return (
    <span
      className={cn('inline-block animate-spin rounded-full border-2 border-current border-t-transparent', className)}
      style={{ width: size, height: size }}
      role="status"
      aria-label="Loading"
    />
  )
}
