import { Link } from 'react-router-dom'
import { ArrowRight, Check } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { APPLICATION_STATUS, INTERNSHIP_STATUS } from '../../shared/constants'
import { cn, formatDate, hasApprovedResume, isOpenApplication, needsResume, primaryInternship } from '../lib/helpers'

const BROWSE = { to: '/app/browse', label: 'Browse companies' }
const APPLICATIONS = { to: '/app/applications', label: 'View applications' }
const INTERNSHIP = { to: '/app/internship', label: 'View internship' }

// Each step knows if it is done, and what to tell the student while it is the next one
function buildSteps({ student, openApps, internship, supervisorName }) {
  const company = internship?.company?.company_name
  const underReview = openApps.some((a) => a.status === APPLICATION_STATUS.UNDER_REVIEW)
  const completed = internship?.status === INTERNSHIP_STATUS.COMPLETED
  const started = internship?.status === INTERNSHIP_STATUS.ONGOING

  return [
    {
      label: 'Resume approved',
      done: hasApprovedResume(student) || !!internship,
      message: !student.resume
        ? 'Upload your resume (PDF, under 1 MB). An administrator must approve it before you can apply.'
        : needsResume(student)
          ? 'Your resume needs changes. Read the feedback and upload a new one.'
          : 'An administrator is checking your resume. You can apply once it is approved.',
      action: { to: '/app/profile', label: needsResume(student) ? 'Upload resume' : 'View my resume' },
    },
    {
      label: 'Supervisor assigned',
      done: !!supervisorName || !!internship,
      message: openApps.length > 0
        ? 'You need a supervisor before your applications can be reviewed. An administrator or staff member will assign one.'
        : 'An administrator or staff member will assign your supervisor. You can apply to companies once you have one.',
      action: openApps.length > 0 ? APPLICATIONS : { to: '/app/profile', label: 'View my profile' },
    },
    {
      label: 'Applied',
      done: openApps.length > 0 || !!internship,
      message: 'Find a company that suits you and send an application.',
      action: BROWSE,
    },
    {
      label: 'Under review',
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
        ? `Your internship at ${company} is planned to end on ${formatDate(internship.end_date)}.`
        : `You have a place at ${company}. It is planned to start on ${formatDate(internship?.start_date)}.`,
      action: INTERNSHIP,
    },
    {
      label: 'Reviewed',
      done: completed && !!internship.review,
      message: `Share your experience at ${company} to help other students.`,
      action: { to: '/app/internship', label: 'Write a review' },
    },
  ]
}

export default function StudentProgress() {
  const { profile, lookups, queries } = useApp()

  const openApps = queries.applicationsByStudent(profile.student_id).filter(isOpenApplication)
  const latest = primaryInternship(queries.internshipsByStudent(profile.student_id))
  // Applying again after a finished, reviewed internship starts a new round
  const finished = latest?.status === INTERNSHIP_STATUS.COMPLETED && !!latest.review
  const internship = finished && openApps.length > 0 ? null : latest
  const supervisorName = lookups.userOfStaff(profile.supervisor_id)?.name

  const steps = buildSteps({ student: profile, openApps, internship, supervisorName })
  const nextIndex = steps.findIndex((s) => !s.done)
  const next = steps[nextIndex]

  return (
    <section className="card p-5" aria-label="Your internship progress">
      {/* Phones: a short summary instead of the full list */}
      <div className="sm:hidden">
        <p className="text-sm font-semibold text-ink">{next ? `${nextIndex} of ${steps.length} steps done` : `All ${steps.length} steps done`}</p>
        <div className="mt-2 flex gap-1" aria-hidden="true">
          {steps.map((s, i) => (
            <span key={s.label} className={cn('h-2 flex-1 rounded-full', s.done ? 'bg-emerald-700' : i === nextIndex ? 'bg-brand-600' : 'bg-slate-200')} />
          ))}
        </div>
      </div>
      <ol className="hidden gap-2 sm:grid sm:grid-cols-7">
        {steps.map((s, i) => {
          const isNext = i === nextIndex
          return (
            <li key={s.label} aria-current={isNext ? 'step' : undefined} className="flex flex-col items-center gap-2 text-center">
              <span
                className={cn(
                  'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
                  s.done ? 'bg-emerald-700 text-white'
                    : isNext ? 'bg-brand-600 text-white ring-4 ring-brand-100'
                      : 'bg-slate-100 text-muted',
                )}
              >
                {s.done ? <Check size={16} aria-hidden="true" /> : i + 1}
              </span>
              <span className={cn('text-sm', s.done || isNext ? 'font-medium text-ink' : 'text-muted')}>
                {s.label}
                {s.done && <span className="sr-only"> (done)</span>}
              </span>
            </li>
          )
        })}
      </ol>
      <div className="mt-4 flex flex-col items-start gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-600">
          <span className="font-semibold text-ink">{next ? 'Next: ' : 'All done. '}</span>
          {next ? next.message : 'Your internship is finished and reviewed.'}
        </p>
        {next && (
          <Link to={next.action.to} className="btn-secondary btn-sm shrink-0">{next.action.label} <ArrowRight size={15} /></Link>
        )}
      </div>
    </section>
  )
}
