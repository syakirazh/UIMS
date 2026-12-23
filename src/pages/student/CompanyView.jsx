import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, MapPin, Mail, Globe, Users2, Building2, Briefcase, Banknote, Send, AlertCircle,
  CheckCircle2, ListChecks, Star, MessageSquareQuote,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { EmptyState, CompanyMark, RatingStars } from '../../components/ui'
import { Modal } from '../../components/Modal'
import BusyButton from '../../components/BusyButton'
import { TextArea } from '../../components/Form'
import { useToast } from '../../components/Toast'
import { formatDate, cn, companyRating, hasApprovedResume, needsResume, salaryRange, websiteUrl, APPLICATION_STATUS_META } from '../../lib/helpers'
import { usePageTitle } from '../../lib/usePageTitle'
import { APPLICATION_STATUS } from '../../../shared/constants'

function FactRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <span className="inline-flex items-center gap-2 text-sm text-muted"><Icon size={16} className="text-slate-400" /> {label}</span>
      <span className="text-right text-sm font-medium text-ink">{value}</span>
    </div>
  )
}

export default function CompanyView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { profile, lookups, queries, actions } = useApp()
  const toast = useToast()
  const studentId = profile.student_id

  const company = lookups.companyById(id)
  usePageTitle(company?.company_name || 'Company not found')
  const [open, setOpen] = useState(false)
  const [motivation, setMotivation] = useState('')
  const [error, setError] = useState('')

  if (!company) {
    return <EmptyState icon={Building2} title="Company not found" message="This company may have been removed." action={<Link to="/app/browse" className="btn-primary">Back to browse</Link>} />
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
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/app/browse'))

  return (
    <div className="space-y-6">
      <button onClick={goBack} className="max-sm:min-h-10 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink cursor-pointer">
        <ArrowLeft size={16} /> Back
      </button>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card p-6">
            <div className="flex flex-wrap items-start gap-4">
              <CompanyMark name={company.company_name} size={60} />
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-ink">{company.company_name}</h1>
                <p className="mt-0.5 font-medium text-brand-600">{company.field_of_work}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                  <span className="inline-flex items-center gap-1.5"><MapPin size={15} /> {company.address || 'No location given'}</span>
                  {count > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Star size={14} className="fill-amber-400 text-amber-400" />
                      <span className="font-semibold text-ink">{avg.toFixed(1)}</span> ({count} reviews)
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="text-lg font-semibold text-ink">About the internship</h2>
            <p className="mt-2 leading-relaxed text-slate-600">{company.description || 'This company has not added a description yet.'}</p>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-line p-4 text-center">
                <p className="font-display text-2xl font-bold text-brand-700">{enriched.slotsLeft}</p>
                <p className="text-xs text-muted">of {company.openings} intake slots left</p>
              </div>
              <div className="rounded-xl border border-line p-4 text-center">
                <p className="font-display text-2xl font-bold text-teal-700">{enriched.internsCount}</p>
                <p className="text-xs text-muted">Interns hosted</p>
              </div>
              <div className="rounded-xl border border-line p-4 text-center">
                <p className="font-display text-2xl font-bold text-violet-700">{enriched.applicantsCount}</p>
                <p className="text-xs text-muted">Total applicants</p>
              </div>
            </div>
          </div>

          {/* What they're looking for */}
          <div className="card p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-ink"><ListChecks size={20} className="text-brand-600" /> What they're looking for</h2>
            {criteria.length > 0 ? (
              <ul className="mt-3 space-y-1.5">
                {criteria.map((c) => (
                  <li key={c} className="flex items-start gap-2 text-sm text-slate-600"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-500" /> {c}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted">Selection criteria not specified.</p>
            )}

            {skills.length > 0 && (
              <>
                <h3 className="mt-5 font-semibold text-ink">Skills they value</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {skills.map((s) => (
                    <span key={s} className="rounded-md bg-brand-50 px-2.5 py-1 text-sm font-medium text-brand-700">{s}</span>
                  ))}
                </div>
              </>
            )}

            <div className="mt-5 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700"><Banknote size={20} /></span>
              <div>
                <p className="text-xs font-medium text-emerald-800">Estimated monthly allowance</p>
                <p className="text-lg font-bold text-emerald-900">{salaryRange(company.salary_min, company.salary_max)}<span className="text-sm font-normal text-emerald-700"> / month</span></p>
              </div>
            </div>
          </div>

          {/* Intern ratings */}
          <div className="card p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-ink"><Star size={20} className="text-amber-500" /> Intern ratings</h2>
            {count > 0 ? (
              <>
                <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
                  <div className="text-center sm:w-40">
                    <p className="font-display text-5xl font-bold text-ink">{avg.toFixed(1)}</p>
                    <div className="mt-1 flex justify-center"><RatingStars value={avg} size={18} /></div>
                    <p className="mt-1 text-xs text-muted">{count} review{count === 1 ? '' : 's'}</p>
                  </div>
                  <div className="flex-1 space-y-1.5 self-stretch">
                    {[5, 4, 3, 2, 1].map((star) => {
                      const c = breakdown[star - 1] || 0
                      const pct = count ? Math.round((c / count) * 100) : 0
                      return (
                        <div key={star} className="flex items-center gap-2 text-xs">
                          <span className="inline-flex w-7 items-center gap-0.5 text-muted">{star}<Star size={10} className="fill-slate-300 text-slate-300" /></span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} /></div>
                          <span className="w-6 text-right text-muted">{c}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {writtenReviews.length > 0 && (
                  <div className="mt-6 space-y-3 border-t border-line pt-4">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-ink"><MessageSquareQuote size={16} className="text-brand-600" /> What past interns say</h3>
                    {writtenReviews.map((r, idx) => (
                      <div key={idx} className="rounded-lg bg-slate-50 p-3">
                        <RatingStars value={r.rating} size={14} />
                        <p className="mt-1 text-sm text-slate-600">“{r.comment}”</p>
                        <p className="mt-1 text-xs text-muted">— {r.author}, {formatDate(r.date)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="mt-2 text-sm text-muted">No intern ratings yet for this company.</p>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="card p-5 lg:sticky lg:top-20">
            {existing && !rejected ? (
              <div className="rounded-lg border border-line bg-slate-50 p-4 text-center">
                <p className="text-sm text-muted">Your application status</p>
                <div className="mt-2 flex justify-center">
                  <span className={cn('badge', APPLICATION_STATUS_META[existing.status].badge)}>
                    {APPLICATION_STATUS_META[existing.status].label}
                  </span>
                </div>
                <p className="mt-2 text-xs text-muted">Applied {formatDate(existing.date_applied)}</p>
                <Link to="/app/applications" className="btn-secondary btn-sm mt-3 w-full">Track applications</Link>
              </div>
            ) : (
              <>
                {rejected && (
                  <div className="mb-4 rounded-lg border border-line bg-slate-50 p-4">
                    <p className="text-xs text-muted">Your application from {formatDate(rejected.date_applied)} was rejected.</p>
                    {rejected.review_note && <p className="mt-2 text-xs text-slate-600">“{rejected.review_note}”</p>}
                  </div>
                )}
                {activeInternship ? (
                  <p className="text-sm text-muted">
                    You can't apply while you have an active internship at{' '}
                    <span className="font-medium text-ink">{activeInternship.company?.company_name}</span>.
                  </p>
                ) : !hasApprovedResume(profile) ? (
                  <>
                    <p className="text-sm font-semibold text-ink">{needsResume(profile) ? 'Submit your resume first' : 'Your resume is being checked'}</p>
                    <p className="mt-1 text-xs text-muted">You can apply once an administrator approves your resume.</p>
                    <Link to="/app/profile" className="btn-primary mt-3 w-full py-3">{needsResume(profile) ? 'Upload resume' : 'View my resume'}</Link>
                  </>
                ) : !profile.supervisor_id ? (
                  <>
                    <p className="text-sm font-semibold text-ink">You need a supervisor first</p>
                    <p className="mt-1 text-xs text-muted">An administrator or lecturer will assign your academic supervisor. You can apply once you have one.</p>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-semibold text-ink">Interested in this company?</p>
                    <p className="mt-1 text-xs text-muted">
                      {enriched.slotsLeft === 0
                        ? 'All intake slots are taken right now. You can still apply in case one opens up.'
                        : 'Submit an application — your academic supervisor will review it.'}
                    </p>
                    <button onClick={() => { setMotivation(''); setError(''); setOpen(true) }} className="btn-cta mt-3 w-full py-3">
                      <Send size={18} /> {rejected ? 'Apply again' : 'Apply now'}
                    </button>
                  </>
                )}
              </>
            )}

            <div className="mt-5 border-t border-line pt-4">
              <h3 className="flex items-center gap-2 font-semibold text-ink"><Building2 size={16} className="text-slate-400" /> Company details</h3>
              <FactRow icon={Briefcase} label="Field" value={company.field_of_work} />
              <FactRow icon={Banknote} label="Allowance" value={salaryRange(company.salary_min, company.salary_max)} />
              <FactRow icon={Users2} label="Company size" value={company.size || '—'} />
              <FactRow icon={Globe} label="Website" value={company.website ? <a href={websiteUrl(company.website)} target="_blank" rel="noreferrer" className="break-all text-brand-700 hover:underline">{company.website}</a> : '—'} />
              <div className="mt-2 rounded-lg bg-slate-50 p-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted"><Mail size={13} /> Contact email</p>
                <a href={`mailto:${company.email}`} className="mt-0.5 block break-all text-sm font-medium text-brand-700 hover:text-brand-800">{company.email}</a>
                {company.contact_person && <p className="mt-1 text-xs text-muted">{company.contact_person}</p>}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Apply — ${company.company_name}`}
        description={company.field_of_work}
        footer={
          <>
            <button onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <BusyButton onClick={submit} className="btn-cta"><Send size={16} /> Submit application</BusyButton>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-sm text-brand-800">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            Tell your supervisor why you'd be a good fit at this company. A clear motivation improves your chances.
          </div>
          <TextArea
            label="Motivation"
            value={motivation}
            onChange={(e) => { setMotivation(e.target.value); setError('') }}
            error={error}
            rows={5}
            placeholder="I'm interested in interning here because…"
          />
        </div>
      </Modal>
    </div>
  )
}
