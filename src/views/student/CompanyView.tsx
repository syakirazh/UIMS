import { useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft, MapPin, Mail, Globe, Users2, Building2, Briefcase, Banknote, Send, AlertCircle,
  CheckCircle2, ListChecks, Star, MessageSquareQuote,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { EmptyState, CompanyMark, RatingStars } from '@/components/ui/Primitives'
import { Modal } from '@/components/ui/Modal'
import BusyButton from '@/components/ui/BusyButton'
import { TextArea } from '@/components/ui/Form'
import { useToast } from '@/components/ui/Toast'
import { formatDate, cn, companyRating, hasApprovedResume, needsResume, salaryRange, websiteUrl, APPLICATION_STATUS_META } from '../../lib/helpers'
import { usePageTitle } from '../../lib/usePageTitle'
import { APPLICATION_STATUS } from '../../../shared/constants'

function FactRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="inline-flex items-center gap-1.5 text-xs text-muted"><Icon size={13} className="text-muted/70" /> {label}</span>
      <span className="text-right text-xs font-medium text-ink">{value}</span>
    </div>
  )
}

export default function CompanyView() {
  const { id } = useParams()
  const router = useRouter()
  const { profile, lookups, queries, actions } = useApp()
  const toast = useToast()
  const studentId = profile.student_id

  const company = lookups.companyById(id)
  usePageTitle(company?.company_name || 'Company not found')
  const [open, setOpen] = useState(false)
  const [motivation, setMotivation] = useState('')
  const [error, setError] = useState('')

  if (!company) {
    return <EmptyState icon={Building2} title="Company not found" message="This company may have been removed." action={<Link href="/app/browse" className="btn-primary">Back to browse</Link>} />
  }

  const enriched = queries.enrichCompany(company)
  // Latest application here, ignoring withdrawn ones
  const existing = queries.applicationsByStudent(studentId).find(
    (a) => a.company_id === id && a.status !== APPLICATION_STATUS.WITHDRAWN,
  )
  const rejected = existing?.status === APPLICATION_STATUS.REJECTED ? existing : null
  const activeInternship = queries.activeInternshipOf(studentId)
  const { avg, count, breakdown } = companyRating(company.rating_breakdown)
  const criteria = company.criteria || []
  const skills = company.skills || []

  // Written reviews from actual past interns at this company. Other students don't see who wrote them.
  const writtenReviews = queries.allInternships()
    .filter((i) => i.company_id === id && i.review)
    .map((i) => ({ rating: i.review.rating, comment: i.review.comment, date: i.review.date_created, author: i.student_id === studentId ? 'You' : 'Former intern' }))

  const submit = async () => {
    if (motivation.trim().length < 20) {
      setError('Please write at least 20 characters so your supervisor understands your interest.')
      return
    }
    const res = await actions.applyToCompany(studentId, id, motivation.trim())
    if (!res.ok) return setError(res.error)
    setOpen(false)
    setMotivation('')
    setError('')
    toast(`Application submitted to ${company.company_name}!`, 'success')
  }

  // Opened from a link or a new tab, there is no earlier page of ours to return to
  const goBack = () => (window.history.length > 1 ? router.back() : router.push('/app/browse'))

  return (
    <div className="space-y-3">
      <button onClick={goBack} className="inline-flex items-center gap-1 text-xs font-medium text-muted transition-colors hover:text-ink cursor-pointer">
        <ArrowLeft size={14} /> Back
      </button>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-stretch">
        <section className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface lg:col-span-8">
          <div className="flex flex-1 flex-col divide-y divide-line/60">
            {/* Header */}
            <div className="flex items-center gap-3.5 p-4">
              <CompanyMark name={company.company_name} size={44} />
              <div className="min-w-0 flex-1 leading-[1.2]">
                <h1 className="truncate text-lg font-bold tracking-tight text-ink">{company.company_name}</h1>
                <p className="text-xs font-medium text-muted">{company.field_of_work}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted">
                  <span className="inline-flex items-center gap-1"><MapPin size={12} /> {company.address || 'No location given'}</span>
                  {count > 0 && (
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Star size={11} className="fill-amber-400 text-amber-400" />
                      <strong className="font-semibold text-ink">{avg.toFixed(1)}</strong> ({count} review{count === 1 ? '' : 's'})
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* About & KPI strip */}
            <div className="p-4">
              <h2 className="text-sm font-semibold text-ink">About the internship</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">{company.description || 'This company has not added a description yet.'}</p>

              <div className="mt-3 flex flex-wrap items-center gap-x-8 gap-y-2 pt-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-base font-bold tabular-nums text-ink">{enriched.slotsLeft}</span>
                  <span className="text-xs text-muted">of {company.openings} slots left</span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-base font-bold tabular-nums text-ink">{enriched.internsCount}</span>
                  <span className="text-xs text-muted">interns hosted</span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-base font-bold tabular-nums text-ink">{enriched.applicantsCount}</span>
                  <span className="text-xs text-muted">applicants</span>
                </div>
              </div>
            </div>

            {/* Requirements & Skills */}
            <div className="grid flex-1 grid-cols-1 gap-4 p-4 sm:grid-cols-2">
              <div>
                <h2 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <ListChecks size={15} className="text-brand-600" /> What they're looking for
                </h2>
                {criteria.length > 0 ? (
                  <ul className="mt-2 space-y-1">
                    {criteria.map((c) => (
                      <li key={c} className="flex items-start gap-1.5 text-xs text-muted">
                        <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-600" /> {c}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-xs text-muted">Selection criteria not specified.</p>
                )}
              </div>

              {skills.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-ink">Skills they value</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {skills.map((s) => (
                      <span key={s} className="rounded-md border border-line bg-canvas px-2 py-0.5 text-[11px] font-medium text-ink">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {writtenReviews.length > 0 && (
              <div className="p-4">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <MessageSquareQuote size={14} className="text-brand-600" /> What past interns say
                </h3>
                <div className="mt-2.5 divide-y divide-line/60">
                  {writtenReviews.map((r, idx) => (
                    <div key={idx} className="py-2 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <RatingStars value={r.rating} size={12} />
                        <span className="text-[10.5px] tabular-nums text-muted">{r.author} {formatDate(r.date)}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted">“{r.comment}”</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </section>

        <aside className="flex flex-col divide-y divide-line/60 overflow-hidden rounded-xl border border-line bg-surface lg:col-span-4">
          <div className="p-4">
            {existing && !rejected ? (
              <div className="text-center">
                <p className="text-[11px] text-muted">Your application status</p>
                <div className="mt-1.5 flex justify-center">
                  <span className={cn('badge', APPLICATION_STATUS_META[existing.status].badge)}>
                    {APPLICATION_STATUS_META[existing.status].label}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] tabular-nums text-muted">Applied {formatDate(existing.date_applied)}</p>
                <Link href="/app/applications" className="btn-secondary btn-sm mt-2.5 h-8 w-full justify-center text-xs">Track applications</Link>
              </div>
            ) : (
              <div>
                {rejected && (
                  <div className="mb-3 border-l-2 border-red-300 pl-2.5">
                    <p className="text-[11px] text-muted">Your application from {formatDate(rejected.date_applied)} was rejected.</p>
                    {rejected.review_note && <p className="mt-1 text-[11px] text-ink">“{rejected.review_note}”</p>}
                  </div>
                )}
                {activeInternship ? (
                  <p className="text-xs leading-relaxed text-muted">
                    You can't apply while you have an active internship at{' '}
                    <span className="font-medium text-ink">{activeInternship.company?.company_name}</span>.
                  </p>
                ) : !hasApprovedResume(profile) ? (
                  <>
                    <p className="text-xs font-semibold text-ink">{needsResume(profile) ? 'Submit your resume first' : 'Your resume is being checked'}</p>
                    <p className="mt-0.5 text-[11px] text-muted">You can apply once the coordinator approves your resume.</p>
                    <Link href="/app/profile" className="btn-primary btn-sm mt-2.5 h-8 w-full justify-center text-xs">{needsResume(profile) ? 'Upload resume' : 'View my resume'}</Link>
                  </>
                ) : !profile.supervisor_id ? (
                  <>
                    <p className="text-xs font-semibold text-ink">You need a supervisor first</p>
                    <p className="mt-0.5 text-[11px] text-muted">A coordinator or lecturer will assign your supervisor before you can apply.</p>
                  </>
                ) : (
                  <>
                    <p className="text-xs font-semibold text-ink">Interested in this company?</p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {enriched.slotsLeft === 0
                        ? 'All intake slots are taken right now. You can still apply in case one opens up.'
                        : 'Submit an application for your academic supervisor to review.'}
                    </p>
                    <button onClick={() => { setMotivation(''); setError(''); setOpen(true) }} className="btn-cta btn-sm mt-2.5 h-8 w-full justify-center text-xs">
                      <Send size={13} /> {rejected ? 'Apply again' : 'Apply now'}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="p-4">
            <h3 className="text-xs font-semibold text-ink">Company details</h3>
            <div className="mt-1 divide-y divide-line/60">
              <FactRow icon={Briefcase} label="Field" value={company.field_of_work} />
              <FactRow icon={Banknote} label="Allowance" value={salaryRange(company.salary_min, company.salary_max)} />
              <FactRow icon={Users2} label="Size" value={company.size || '-'} />
              <FactRow icon={Globe} label="Website" value={company.website ? <a href={websiteUrl(company.website)} target="_blank" rel="noreferrer" className="break-all text-brand-600 hover:underline">{company.website}</a> : '-'} />
            </div>
            <div className="mt-2.5 border-t border-line/60 pt-2.5">
              <p className="flex items-center gap-1.5 text-[11px] text-muted"><Mail size={12} /> Contact email</p>
              <a href={`mailto:${company.email}`} className="mt-0.5 block break-all text-xs font-medium text-brand-600 hover:underline">{company.email}</a>
              {company.contact_person && <p className="mt-0.5 text-[11px] text-muted">{company.contact_person}</p>}
            </div>
          </div>

          <div className="flex-1 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Star size={13} className="text-amber-500" /> Intern ratings
            </h3>
            {count > 0 ? (
              <div className="mt-2.5 space-y-2.5">
                <div className="flex items-center gap-3">
                  <p className="font-display text-2xl font-bold tabular-nums leading-none text-ink">{avg.toFixed(1)}</p>
                  <div className="leading-[1.2]">
                    <RatingStars value={avg} size={12} />
                    <p className="mt-0.5 text-[10.5px] text-muted">{count} review{count === 1 ? '' : 's'}</p>
                  </div>
                </div>
                <div className="space-y-1">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const c = breakdown[star - 1] || 0
                    const pct = count ? Math.round((c / count) * 100) : 0
                    return (
                      <div key={star} className="flex items-center gap-2 text-[10.5px]">
                        <span className="inline-flex w-5 items-center gap-0.5 tabular-nums text-muted">{star}<Star size={9} className="fill-slate-300 text-slate-300" /></span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} /></div>
                        <span className="w-4 text-right tabular-nums text-muted">{c}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <p className="mt-1.5 text-xs text-muted">No ratings yet.</p>
            )}
          </div>
        </aside>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Apply - ${company.company_name}`}
        description={company.field_of_work}
        size="sm"
        footer={
          <>
            <button onClick={() => setOpen(false)} className="btn-secondary btn-sm h-8 px-3 text-xs">Cancel</button>
            <BusyButton onClick={submit} className="btn-cta btn-sm h-8 px-3 text-xs"><Send size={13} /> Submit application</BusyButton>
          </>
        }
      >
        <div className="space-y-3">
          <div className="flex items-start gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs text-brand-800">
            <AlertCircle size={14} className="mt-0.5 shrink-0" />
            Tell your supervisor why you'd be a good fit at this company.
          </div>
          <TextArea
            label="Motivation"
            value={motivation}
            onChange={(e) => { setMotivation(e.target.value); setError('') }}
            error={error}
            rows={4}
            placeholder="I'm interested in interning here because..."
          />
        </div>
      </Modal>
    </div>
  )
}
