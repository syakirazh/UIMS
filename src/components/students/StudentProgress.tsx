'use client'

import Link from 'next/link'
import { ArrowRight, Check } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { APPLICATION_STATUS, INTERNSHIP_STATUS } from '@shared/constants'
import { cn, formatDate, hasApprovedResume, isOpenApplication, needsResume, primaryInternship } from '@/lib/helpers'

const BROWSE = { to: '/app/browse', label: 'Browse companies' }
const APPLICATIONS = { to: '/app/applications', label: 'View applications' }
const INTERNSHIP = { to: '/app/internship', label: 'View internship' }

function buildSteps({ student, openApps, internship, supervisorName }: any) {
  const company = internship?.company?.company_name
  const underReview = openApps.some((a: any) => a.status === APPLICATION_STATUS.UNDER_REVIEW)
  const completed = internship?.status === INTERNSHIP_STATUS.COMPLETED
  const started = internship?.status === INTERNSHIP_STATUS.ONGOING

  return [
    {
      label: 'Resume',
      done: hasApprovedResume(student) || !!internship,
      message: !student.resume
        ? 'Upload your resume (PDF, under 1 MB). An administrator must approve it before you can apply.'
        : needsResume(student)
          ? 'Your resume needs changes. Read the feedback and upload a new one.'
          : 'An administrator is checking your resume. You can apply once it is approved.',
      action: { to: '/app/profile', label: needsResume(student) ? 'Upload resume' : 'View resume' },
    },
    {
      label: 'Supervisor',
      done: !!supervisorName || !!internship,
      message: openApps.length > 0
        ? 'You need a supervisor before your applications can be reviewed.'
        : 'An administrator will assign your supervisor soon.',
      action: openApps.length > 0 ? APPLICATIONS : { to: '/app/profile', label: 'View profile' },
    },
    {
      label: 'Applied',
      done: openApps.length > 0 || !!internship,
      message: 'Find a company that suits you and send an application.',
      action: BROWSE,
    },
    {
      label: 'Review',
      done: underReview || !!internship,
      message: `${supervisorName} will review your application next.`,
      action: APPLICATIONS,
    },
    {
      label: 'Placed',
      done: !!internship,
      message: `${supervisorName} is reviewing your application and will decide on your placement.`,
      action: APPLICATIONS,
    },
    {
      label: 'Completed',
      done: completed,
      message: started
        ? `Your internship at ${company} ends on ${formatDate(internship.end_date)}.`
        : `Your placement at ${company} starts on ${formatDate(internship?.start_date)}.`,
      action: INTERNSHIP,
    },
    {
      label: 'Reviewed',
      done: completed && !!internship.review,
      message: `Share your experience at ${company} to help other students.`,
      action: { to: '/app/internship', label: 'Write review' },
    },
  ]
}

export default function StudentProgress() {
  const { profile, lookups, queries } = useApp()

  const openApps = queries.applicationsByStudent(profile.student_id).filter(isOpenApplication)
  const latest = primaryInternship(queries.internshipsByStudent(profile.student_id))
  const finished = latest?.status === INTERNSHIP_STATUS.COMPLETED && !!latest.review
  const internship = finished && openApps.length > 0 ? null : latest
  const supervisorName = lookups.userOfStaff(profile.supervisor_id)?.name

  const steps = buildSteps({ student: profile, openApps, internship, supervisorName })
  const nextIndex = steps.findIndex((s) => !s.done)
  const next = steps[nextIndex]
  const completedCount = nextIndex === -1 ? steps.length : nextIndex
  const progressPct = Math.round((completedCount / (steps.length - 1)) * 100)

  return (
    <section className="rounded-xl border border-line bg-surface px-4 py-3" aria-label="Your internship progress">
      <div className="sm:hidden">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-ink">
            {next ? `${nextIndex} of ${steps.length} steps done` : `All ${steps.length} steps done`}
          </span>
          {next && <span className="text-muted">Next: {next.label}</span>}
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-500"
            style={{ width: `${Math.min(100, progressPct)}%` }}
          />
        </div>
      </div>

      <div className="relative hidden sm:block">
        <div
          className="absolute left-[7%] right-[7%] top-2.5 h-0.5 rounded-full bg-slate-200"
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-500 ease-out"
            style={{ width: `${Math.min(100, progressPct)}%` }}
          />
        </div>

        <ol className="relative grid grid-cols-7">
          {steps.map((s, i) => {
            const isNext = i === nextIndex
            return (
              <li
                key={s.label}
                aria-current={isNext ? 'step' : undefined}
                className="flex flex-col items-center gap-1 text-center"
              >
                <span
                  className={cn(
                    'inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold transition-all duration-300',
                    s.done
                      ? 'bg-emerald-600 text-white'
                      : isNext
                        ? 'bg-brand-600 text-white ring-2 ring-brand-200'
                        : 'border border-line bg-surface text-muted',
                  )}
                >
                  {s.done ? <Check size={11} strokeWidth={2.8} aria-hidden="true" /> : i + 1}
                </span>
                <span
                  className={cn(
                    'text-[11px] leading-tight transition-colors',
                    s.done || isNext ? 'font-medium text-ink' : 'text-muted',
                  )}
                >
                  {s.label}
                  {s.done && <span className="sr-only"> (done)</span>}
                </span>
              </li>
            )
          })}
        </ol>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-2 text-xs">
        <p className="text-muted">
          <span className="font-semibold text-ink">{next ? 'Next: ' : 'All done. '}</span>
          {next ? next.message : 'Your internship is finished and reviewed.'}
        </p>
        {next && (
          <Link
            href={next.action.to}
            className="inline-flex shrink-0 items-center gap-1 font-medium text-brand-600 hover:text-gold-600"
          >
            {next.action.label} <ArrowRight size={12} />
          </Link>
        )}
      </div>
    </section>
  )
}
