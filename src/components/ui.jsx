import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import { cn, initials, avatarColor, APPLICATION_STATUS_META, INTERNSHIP_STATUS_META, RESUME_STATUS_META } from '../lib/helpers'
import { usePageTitle } from '../lib/usePageTitle'

// ---- Brand logo ----------------------------------------------------------
export function Logo({ variant = 'light', showText = true, className }) {
  const text = variant === 'light' ? 'text-white' : 'text-ink'
  const sub = variant === 'light' ? 'text-brand-200' : 'text-muted'
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg width="34" height="34" viewBox="0 0 32 32" className="shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill={variant === 'light' ? '#ffffff' : '#1F5AA0'} />
        <path d="M16 5L27 10.5L16 16L5 10.5L16 5Z" fill={variant === 'light' ? '#1F5AA0' : '#fff'} />
        <path
          d="M9 13.5V19.5C9 19.5 12 22.5 16 22.5C20 22.5 23 19.5 23 19.5V13.5"
          stroke="#0F766E"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
        <line x1="27" y1="10.5" x2="27" y2="17" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {showText && (
        <span className="leading-none">
          <span className={cn('block font-display text-lg font-bold tracking-tight', text)}>UIMS</span>
          <span className={cn('block text-[10px] font-medium uppercase tracking-wider', sub)}>USAS Internships</span>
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
  const color = avatarColor(name)
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center font-semibold', rounded)}
      style={{ width: size, height: size, background: `${color}1a`, color, fontSize: size * 0.36 }}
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
