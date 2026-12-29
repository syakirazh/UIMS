'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Briefcase, CalendarDays, UserCheck, Building2, MapPin, Star, MessageSquareQuote,
  Award, ShieldCheck, Search, PenLine, Pencil, BookOpen, Plus, CheckCircle2, Clock, AlertCircle,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, StatusBadge, EmptyState, RatingStars, CompanyMark } from '@/components/ui/Primitives'
import { Modal } from '@/components/ui/Modal'
import BusyButton from '@/components/ui/BusyButton'
import { TextArea } from '@/components/ui/Form'
import { useToast } from '@/components/ui/Toast'
import { cn, formatDateRange, isCancelled, savedOn } from '../../lib/helpers'
import { INTERNSHIP_STATUS } from '../../../shared/constants'
import { useLanguage } from '@/lib/translations'

type TabKey = 'logbook' | 'evaluation' | 'review'

const LOGBOOK_STATUS: Record<string, { labelKey: string; className: string; icon: typeof Clock }> = {
  draft: { labelKey: 'intn.statusDraft', className: 'bg-slate-100 text-slate-700', icon: Clock },
  submitted: { labelKey: 'intn.statusPending', className: 'bg-amber-50 text-amber-800', icon: Clock },
  approved: { labelKey: 'intn.statusApproved', className: 'bg-emerald-50 text-emerald-700', icon: CheckCircle2 },
  needs_revision: { labelKey: 'intn.statusRevision', className: 'bg-red-50 text-red-600', icon: AlertCircle },
}

function ScoreRow({ icon: Icon, label, value }: { icon: any; label: string; value: number }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="inline-flex items-center gap-1.5 text-xs text-muted">
        <Icon size={13} className="text-muted/70" /> {label}
      </span>
      <RatingStars value={value} size={13} />
    </div>
  )
}

function InternshipCard({
  intn,
  entries,
  industry,
  onReview,
  onAddLogbook,
}: {
  intn: any
  entries: any[]
  industry: any
  onReview: (intn: any) => void
  onAddLogbook: (intn: any, nextWeek: number) => void
}) {
  const { translate: t } = useLanguage()
  const cancelled = isCancelled(intn)
  const active = intn.status === INTERNSHIP_STATUS.PENDING || intn.status === INTERNSHIP_STATUS.ONGOING
  const [tab, setTab] = useState<TabKey>(active || entries.length > 0 ? 'logbook' : 'evaluation')

  const tabs: Array<{ key: TabKey; label: string; count?: number }> = [
    ...(active || entries.length > 0 ? [{ key: 'logbook' as TabKey, label: t('intn.tabLogbook'), count: entries.length }] : []),
    ...(!cancelled || intn.comment ? [{ key: 'evaluation' as TabKey, label: t('intn.tabEvaluation') }] : []),
    ...(!cancelled ? [{ key: 'review' as TabKey, label: t('intn.tabReview') }] : []),
  ]

  const currentTab = tabs.some((t) => t.key === tab) ? tab : (tabs[0]?.key || 'evaluation')
  const nextWeek = entries.length ? Math.max(...entries.map((e: any) => Number(e.week_number) || 0)) + 1 : 1

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      {/* Compact placement header strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <CompanyMark name={intn.company?.company_name} size={40} />
          <div className="min-w-0 leading-[1.25]">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-semibold text-ink">{intn.company?.company_name}</h2>
              <span className="text-xs text-muted">{intn.company?.field_of_work}</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1">
                <MapPin size={12} className="shrink-0 text-muted/70" /> {intn.company?.address || 'No location given'}
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <CalendarDays size={12} className="shrink-0 text-muted/70" /> {formatDateRange(intn.start_date, intn.end_date)}
              </span>
              <span className="inline-flex items-center gap-1">
                <UserCheck size={12} className="shrink-0 text-muted/70" /> <span className="font-medium text-ink">{intn.supervisorUser?.name}</span>
              </span>
            </div>
          </div>
        </div>
        <StatusBadge status={intn.status} kind="internship" />
      </div>

      {cancelled && (
        <div className="border-b border-line/60 px-4 py-2.5">
          <p className="border-l-2 border-red-300 pl-2.5 text-xs text-muted">
            <span className="font-medium text-ink">Reason:</span> {intn.end_reason}
          </p>
        </div>
      )}

      {/* Clean tabbed bar */}
      {tabs.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/80 px-4 py-2">
          <div role="tablist" className="inline-flex items-center gap-1">
            {tabs.map((item) => {
              const selected = item.key === currentTab
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setTab(item.key)}
                  className={cn(
                    'inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer',
                    selected ? 'bg-brand-50 text-ink' : 'text-muted hover:bg-canvas hover:text-ink',
                  )}
                >
                  {item.label}
                  {typeof item.count === 'number' && (
                    <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] tabular-nums text-muted border border-line/70">
                      {item.count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {currentTab === 'logbook' && active && (
            <button
              type="button"
              onClick={() => onAddLogbook(intn, nextWeek)}
              className="btn-primary btn-sm h-7 px-2.5 text-xs"
            >
              <Plus size={12} /> {t('intn.addWeek').replace('{n}', String(nextWeek))}
            </button>
          )}

          {currentTab === 'review' && intn.status === INTERNSHIP_STATUS.COMPLETED && (
            intn.review ? (
              <button type="button" onClick={() => onReview(intn)} className="btn-secondary btn-sm h-7 px-2.5 text-xs">
                <Pencil size={12} /> {t('intn.editReview')}
              </button>
            ) : (
              <button type="button" onClick={() => onReview(intn)} className="btn-cta btn-sm h-7 px-2.5 text-xs">
                <PenLine size={12} /> {t('intn.writeReview')}
              </button>
            )
          )}
        </div>
      )}

      {/* Tab content */}
      <div>
        {currentTab === 'logbook' && (
          entries.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <BookOpen size={18} className="mx-auto text-muted/60" />
              <p className="mt-2 text-xs font-medium text-ink">{t('intn.noLogbookTitle')}</p>
              <p className="mt-0.5 text-[11px] text-muted">{t('intn.noLogbookDesc')}</p>
              {active && (
                <button type="button" onClick={() => onAddLogbook(intn, 1)} className="btn-primary btn-sm mt-3 h-7 px-3 text-xs">
                  <Plus size={12} /> {t('intn.addWeek').replace('{n}', '1')}
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-line/60">
              {entries.map((entry: any) => {
                const meta = LOGBOOK_STATUS[entry.status] || LOGBOOK_STATUS.submitted
                const Icon = meta.icon
                return (
                  <li key={entry.logbook_id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-ink">{t('intn.week').replace('{n}', String(entry.week_number))}</span>
                        <span className="text-[11px] tabular-nums text-muted">{t('intn.hrs').replace('{n}', String(Number(entry.hours_logged)))}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-muted">{entry.summary}</p>
                      {entry.supervisor_note && (
                        <p className="mt-1.5 border-l-2 border-line pl-2.5 text-[11px] text-ink">
                          <span className="font-semibold">{t('student.supervisorLabel')}</span> {entry.supervisor_note}
                        </p>
                      )}
                    </div>
                    <span className={`badge shrink-0 ${meta.className}`}>
                      <Icon size={11} /> {t(meta.labelKey)}
                    </span>
                  </li>
                )
              })}
            </ul>
          )
        )}

        {currentTab === 'evaluation' && (
          <div className="grid grid-cols-1 divide-y divide-line/60 md:grid-cols-2 md:divide-x md:divide-y-0">
            <div className="p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <ShieldCheck size={14} className="text-brand-600" /> {t('intn.academicSv')}
              </h3>
              {intn.comment ? (
                <div className="mt-2 space-y-2">
                  <div className="divide-y divide-line/60">
                    <ScoreRow icon={Award} label="Company performance" value={intn.comment.company_performance_rating} />
                    <ScoreRow icon={Star} label="Professional score" value={intn.comment.professional_score} />
                  </div>
                  <p className="border-l-2 border-line pl-2.5 text-xs text-muted">“{intn.comment.suitability_note}”</p>
                  <p className="text-[11px] text-muted">{savedOn(intn.comment)}</p>
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-muted">{t('intn.noAcademicEval')}</p>
              )}
            </div>

            <div className="p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Building2 size={14} className="text-brand-600" /> {t('intn.industrySv')}
              </h3>
              {industry ? (
                <div className="mt-2 space-y-2">
                  <p className="text-[11px] text-muted">{industry.supervisor_name} <span className="ml-2">{industry.supervisor_email}</span></p>
                  <div className="divide-y divide-line/60">
                    <ScoreRow icon={Award} label="Technical" value={industry.technical_score} />
                    <ScoreRow icon={ShieldCheck} label="Work ethic" value={industry.work_ethic_score} />
                    <ScoreRow icon={MessageSquareQuote} label="Communication" value={industry.communication_score} />
                  </div>
                  <p className="border-l-2 border-line pl-2.5 text-xs text-muted">“{industry.feedback_note}”</p>
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-muted">{t('intn.noIndustryEval')}</p>
              )}
            </div>
          </div>
        )}

        {currentTab === 'review' && (
          <div className="p-4">
            {intn.review ? (
              <div className="space-y-1.5">
                <RatingStars value={intn.review.rating} size={15} />
                <p className="border-l-2 border-line pl-2.5 text-xs text-muted">“{intn.review.comment}”</p>
                <p className="text-[11px] text-muted">{savedOn(intn.review)}</p>
              </div>
            ) : (
              <p className="text-xs text-muted">
                {intn.status === INTERNSHIP_STATUS.COMPLETED
                  ? t('intn.shareReview')
                  : t('intn.noReviewYet')}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

export default function MyInternship() {
  const { profile, queries, actions } = useApp()
  const { translate: t } = useLanguage()
  const toast = useToast()
  const internships = queries
    .internshipsByStudent(profile.student_id)
    .sort((a: any, b: any) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime())

  const [reviewTarget, setReviewTarget] = useState<any>(null)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')

  const [logbookTarget, setLogbookTarget] = useState<any>(null)
  const [weekNumber, setWeekNumber] = useState(1)
  const [hoursLogged, setHoursLogged] = useState(40)
  const [summary, setSummary] = useState('')
  const [logbookError, setLogbookError] = useState('')

  const openReview = (intn: any) => {
    setReviewTarget(intn)
    setRating(intn.review?.rating || 0)
    setComment(intn.review?.comment || '')
    setError('')
  }

  const submitReview = async () => {
    if (rating === 0) return setError('Please select a star rating.')
    if (comment.trim().length < 10) return setError('Please write a few words about your experience.')
    const res = await actions.saveReview(reviewTarget.internship_id, rating, comment.trim())
    if (!res.ok) return setError(res.error)
    toast(reviewTarget.review ? 'Review updated.' : 'Thanks! Your review has been submitted.', 'success')
    setReviewTarget(null)
  }

  const openAddLogbook = (intn: any, nextWeek: number) => {
    setLogbookTarget(intn)
    setWeekNumber(nextWeek)
    setHoursLogged(40)
    setSummary('')
    setLogbookError('')
  }

  const submitLogbook = async () => {
    if (summary.trim().length < 10) return setLogbookError('Please write at least 10 characters.')
    const res = await actions.submitLogbook(logbookTarget.internship_id, {
      weekNumber,
      hoursLogged,
      summary: summary.trim(),
    })
    if (!res.ok) return setLogbookError(res.error || 'Could not submit logbook.')
    toast('Logbook submitted for supervisor review.', 'success')
    setLogbookTarget(null)
  }

  return (
    <div className="space-y-3">
      <PageHeader title={t('intn.title')} subtitle={t('intn.subtitle')} icon={Briefcase} />

      {internships.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={t('intn.noInternshipTitle')}
          message={t('intn.noInternshipDesc')}
          action={<Link href="/app/browse" className="btn-primary btn-sm h-8 px-3 text-xs"><Search size={13} /> {t('student.browseCompanies')}</Link>}
        />
      ) : (
        <div className="space-y-3">
          {internships.map((i: any) => (
            <InternshipCard
              key={i.internship_id}
              intn={i}
              entries={queries.logbooksForInternship(i.internship_id)}
              industry={queries.industryEvaluationFor(i.internship_id)}
              onReview={openReview}
              onAddLogbook={openAddLogbook}
            />
          ))}
        </div>
      )}

      {/* Add weekly logbook modal */}
      <Modal
        open={!!logbookTarget}
        onClose={() => setLogbookTarget(null)}
        title={t('intn.addLogbookTitle')}
        description={logbookTarget?.company?.company_name || ''}
        size="sm"
        footer={
          <>
            <button onClick={() => setLogbookTarget(null)} className="btn-secondary btn-sm h-8 px-3 text-xs">{t('action.cancel')}</button>
            <BusyButton onClick={submitLogbook} className="btn-primary btn-sm h-8 px-3 text-xs">
              {t('intn.submitWeek').replace('{n}', String(weekNumber))}
            </BusyButton>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="label" htmlFor="modal-logbook-week">{t('intn.weekNumber')}</label>
              <input
                id="modal-logbook-week"
                type="number"
                min={1}
                max={24}
                className="input"
                value={weekNumber}
                onChange={(e) => setWeekNumber(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="label" htmlFor="modal-logbook-hours">{t('intn.hoursLogged')}</label>
              <input
                id="modal-logbook-hours"
                type="number"
                min={0}
                max={60}
                step={0.5}
                className="input"
                value={hoursLogged}
                onChange={(e) => setHoursLogged(Number(e.target.value))}
              />
            </div>
          </div>
          <TextArea
            label={t('intn.tasksLearnings')}
            value={summary}
            onChange={(e) => { setSummary(e.target.value); setLogbookError('') }}
            error={logbookError}
            rows={4}
            placeholder={t('intn.tasksPlaceholder')}
          />
        </div>
      </Modal>

      {/* Review modal */}
      <Modal
        open={!!reviewTarget}
        onClose={() => setReviewTarget(null)}
        title={reviewTarget?.review ? 'Edit your review' : 'Review your internship'}
        description={reviewTarget?.company?.company_name || ''}
        size="sm"
        footer={
          <>
            <button onClick={() => setReviewTarget(null)} className="btn-secondary btn-sm h-8 px-3 text-xs">Cancel</button>
            <BusyButton onClick={submitReview} className="btn-cta btn-sm h-8 px-3 text-xs">
              {reviewTarget?.review ? 'Save changes' : 'Submit review'}
            </BusyButton>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <p className="label">How was your overall experience?</p>
            <RatingStars label="Overall experience" value={rating} size={24} onChange={(v) => { setRating(v); setError('') }} />
          </div>
          <TextArea
            label="Your review"
            value={comment}
            onChange={(e) => { setComment(e.target.value); setError('') }}
            error={error}
            rows={4}
            hint="Other students see this without your name. Your supervisor and coordinator can see who wrote it."
            placeholder="What did you learn? How was the mentorship and culture?"
          />
        </div>
      </Modal>
    </div>
  )
}
