import Link from 'next/link'
import { MapPin, Banknote, Briefcase, CheckCircle2, ArrowRight, Star } from 'lucide-react'
import { CompanyMark } from '@/components/ui/Primitives'
import { cn, companyRating, salaryRange } from '@/lib/helpers'

// `canApply` is false when the student can't apply anywhere at the moment
export default function CompanyCard({ company, applied = false, canApply = true, matchReasons = [] }) {
  const { avg, count } = companyRating(company.rating_breakdown)

  return (
    <Link href={`/app/company/${company.company_id}`} className="group flex flex-col rounded-xl border border-line bg-surface p-3.5 transition-colors hover:border-gold-500/50">
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <CompanyMark name={company.company_name} size={32} />
          <div className="min-w-0 leading-[1.2]">
            <h3 className="truncate text-sm font-semibold text-ink transition-colors group-hover:text-brand-600">
              {company.company_name}
            </h3>
            <p className="truncate text-[11px] text-muted">{company.field_of_work}</p>
          </div>
        </div>
        {applied ? (
          <span className="badge shrink-0 bg-emerald-50 text-emerald-700"><CheckCircle2 size={11} /> Applied</span>
        ) : (
          <span className={cn('badge shrink-0', company.slotsLeft > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600')}>
            {company.slotsLeft > 0 ? `${company.slotsLeft} left` : 'Full'}
          </span>
        )}
      </div>

      <p className="mt-2.5 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">{company.description || 'No description yet.'}</p>

      {matchReasons?.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {matchReasons.slice(0, 2).map((reason) => (
            <span
              key={reason}
              className="inline-flex items-center rounded border border-line bg-brand-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-700"
            >
              {reason}
            </span>
          ))}
        </div>
      )}

      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
        {count > 0 && (
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Star size={11} className="fill-amber-400 text-amber-400" />
            <strong className="font-semibold text-ink">{avg.toFixed(1)}</strong>
            <span>({count})</span>
          </span>
        )}
        <span className="inline-flex items-center gap-1 truncate"><MapPin size={11} className="shrink-0" /> {company.address || 'No location'}</span>
        <span className="inline-flex items-center gap-1 tabular-nums"><Banknote size={11} className="shrink-0" /> {salaryRange(company.salary_min, company.salary_max)}</span>
      </div>

      <div className="mt-2.5 flex items-center justify-between border-t border-line/60 pt-2 text-[11px]">
        <span className="inline-flex items-center gap-1 tabular-nums text-muted"><Briefcase size={11} className="text-teal-600" /> {company.internsCount} intern{company.internsCount === 1 ? '' : 's'}</span>
        <span className="inline-flex items-center gap-1 font-medium text-brand-600 group-hover:text-gold-600">{canApply && !applied ? 'View & apply' : 'View details'} <ArrowRight size={11} /></span>
      </div>
    </Link>
  )
}
