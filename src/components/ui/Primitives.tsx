import type { ReactNode } from 'react'
import Link from 'next/link'
import { cn, initials, avatarColor, APPLICATION_STATUS_META, INTERNSHIP_STATUS_META, RESUME_STATUS_META } from '@/lib/helpers'
import { usePageTitle } from '@/lib/usePageTitle'

export { Logo } from './BrandLogo'
export { CompanyMark } from './CompanyMark'
export { RatingStars } from './RatingStars'

export function Avatar({ name, size = 40, className }: { name?: string; size?: number; className?: string }) {
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white', className)}
      style={{ width: size, height: size, background: avatarColor(name), fontSize: size * 0.38 }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}

export function Badge({ children, className, dot }: { children: ReactNode; className?: string; dot?: string }) {
  return (
    <span className={cn('badge', className)}>
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dot)} />}
      {children}
    </span>
  )
}

const STATUS_META: Record<string, Record<string, { badge: string; dot: string; label: string }>> = {
  application: APPLICATION_STATUS_META,
  internship: INTERNSHIP_STATUS_META,
  resume: RESUME_STATUS_META,
}

export function StatusBadge({ status, kind = 'application' }: { status: string; kind?: 'application' | 'internship' | 'resume' }) {
  const meta = STATUS_META[kind]?.[status]
  if (!meta) return null
  return (
    <Badge className={meta.badge} dot={meta.dot}>
      {meta.label}
    </Badge>
  )
}

export function SkillTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
      {children}
    </span>
  )
}

export function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  accent = 'brand',
  to,
}: {
  icon?: any
  label: string
  value: ReactNode
  sub?: ReactNode
  accent?: 'brand' | 'teal' | 'emerald' | 'amber' | 'violet' | 'rose'
  to?: string
}) {
  const accents: Record<string, string> = {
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
  return to ? <Link href={to} className="card-interactive block p-5">{body}</Link> : <div className="card p-5">{body}</div>
}

export function PageHeader({
  title,
  tabTitle = title,
  subtitle,
  children,
  icon: Icon,
}: {
  title: string
  tabTitle?: string
  subtitle?: string
  children?: ReactNode
  icon?: any
}) {
  usePageTitle(tabTitle)
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2.5">
        {Icon && (
          <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700 sm:inline-flex">
            <Icon size={16} />
          </span>
        )}
        <div>
          <h1 className="text-lg font-bold leading-tight text-ink sm:text-xl">{title}</h1>
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  message,
  action,
}: {
  icon?: any
  title: string
  message?: string
  action?: ReactNode
}) {
  return (
    <div className="card flex flex-col items-center justify-center gap-2 px-5 py-10 text-center">
      {Icon && (
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
          <Icon size={20} />
        </span>
      )}
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {message && <p className="max-w-sm text-xs text-muted">{message}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function InfoRow({ icon: Icon, label, value }: { icon?: any; label: string; value: ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      {Icon && <Icon size={16} className="shrink-0 text-slate-400" />}
      <span className="text-muted">{label}</span>
      <span className="ml-auto font-medium text-ink">{value}</span>
    </div>
  )
}

export function Spinner({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn('inline-block animate-spin rounded-full border-2 border-current border-t-transparent', className)}
      style={{ width: size, height: size }}
      role="status"
      aria-label="Loading"
    />
  )
}
