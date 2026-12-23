import { Link } from 'react-router-dom'
import { MapPin, Banknote, Briefcase, CheckCircle2, ArrowRight, Star } from 'lucide-react'
import { CompanyMark } from './ui'
import { cn, companyRating, salaryRange } from '../lib/helpers'

// `canApply` is false when the student can't apply anywhere at the moment
export default function CompanyCard({ company, applied = false, canApply = true }) {
  const { avg, count } = companyRating(company.rating_breakdown)

  return (
    <Link to={`/app/company/${company.company_id}`} className="card-interactive group flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <CompanyMark name={company.company_name} size={48} />
        {applied ? (
          <span className="badge bg-emerald-100 text-emerald-800"><CheckCircle2 size={13} /> Applied</span>
        ) : (
          <span className={cn('badge', company.slotsLeft > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600')}>
            {company.slotsLeft > 0 ? `${company.slotsLeft} slot${company.slotsLeft === 1 ? '' : 's'} left` : 'Full'}
          </span>
        )}
      </div>

      <h3 className="mt-3 text-base font-semibold text-ink transition-colors group-hover:text-brand-700">
        {company.company_name}
      </h3>
      <p className="text-sm font-medium text-brand-600">{company.field_of_work}</p>

      {/* Rating */}
      <div className="mt-1.5 flex items-center gap-1.5 text-sm">
        {count > 0 ? (
          <>
            <Star size={15} className="fill-amber-400 text-amber-400" />
            <span className="font-semibold text-ink">{avg.toFixed(1)}</span>
            <span className="text-muted">({count})</span>
          </>
        ) : (
          <span className="text-xs text-muted">No ratings yet</span>
        )}
      </div>

      <p className="mt-2 line-clamp-2 flex-1 text-sm text-muted">{company.description || 'No description yet.'}</p>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
        <span className="inline-flex items-center gap-1"><MapPin size={13} /> {company.address || 'No location given'}</span>
        <span className="inline-flex items-center gap-1"><Banknote size={13} /> {salaryRange(company.salary_min, company.salary_max)}</span>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-sm">
        <span className="inline-flex items-center gap-1.5 text-muted"><Briefcase size={14} className="text-teal-600" /> {company.internsCount} intern{company.internsCount === 1 ? '' : 's'}</span>
        <span className="inline-flex items-center gap-1 font-medium text-brand-600">{canApply && !applied ? 'View & apply' : 'View details'} <ArrowRight size={14} /></span>
      </div>
    </Link>
  )
}
