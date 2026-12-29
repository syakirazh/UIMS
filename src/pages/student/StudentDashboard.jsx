import { Link } from 'react-router-dom'
import {
  Search, Briefcase, ArrowRight, Building2, CalendarDays, UserCheck,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, StatusBadge, EmptyState, CompanyMark } from '../../components/ui'
import CompanyCard from '../../components/CompanyCard'
import StudentProgress from '../../components/StudentProgress'
import { INTERNSHIP_STATUS } from '../../../shared/constants'
import { formatDate, formatDateRange, isActiveInternship, primaryInternship, readyToApply } from '../../lib/helpers'

function progressPct(start, end, today) {
  const s = new Date(start), e = new Date(end), now = new Date(today)
  if (now <= s) return 0
  if (now >= e) return 100
  return Math.round(((now - s) / (e - s)) * 100)
}

export default function StudentDashboard() {
  const { currentUser, profile, queries, today } = useApp()
  const studentId = profile.student_id

  const apps = queries.applicationsByStudent(studentId)
  const internships = queries.internshipsByStudent(studentId)
  const active = primaryInternship(internships)
  const placed = !!active && isActiveInternship(active) // can't apply anywhere until it ends
  const progress = active ? `${progressPct(active.start_date, active.end_date, today)}%` : ''

  const appliedIds = new Set(apps.map((a) => a.company_id))
  const recommended = queries.allCompanies().filter((c) => !appliedIds.has(c.company_id)).slice(0, 3)

  return (
    <div className="space-y-6">
      <PageHeader tabTitle="Dashboard" title={`Welcome back, ${currentUser.name.split(' ')[0]}`} subtitle={placed ? "Here's where your internship stands today." : "Here's where your internship search stands today."}>
        {placed
          ? <Link to="/app/internship" className="btn-primary"><Briefcase size={18} /> View my internship</Link>
          : <Link to="/app/browse" className="btn-primary"><Search size={18} /> Find internships</Link>}
      </PageHeader>

      <StudentProgress />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {active ? (
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line bg-slate-50/60 px-5 py-3">
                <h2 className="font-semibold text-ink">{active.status === INTERNSHIP_STATUS.COMPLETED ? 'Past internship' : 'Current internship'}</h2>
                <StatusBadge status={active.status} kind="internship" />
              </div>
              <div className="p-5">
                <div className="flex items-start gap-4">
                  <CompanyMark name={active.company?.company_name} size={52} />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-semibold text-ink">{active.company?.company_name}</h3>
                    <p className="text-sm text-muted">{[active.company?.field_of_work, active.company?.address].filter(Boolean).join(' · ')}</p>
                  </div>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="flex items-center gap-2 text-sm text-muted"><UserCheck size={16} className="text-slate-400" /> Supervisor: <span className="font-medium text-ink">{active.supervisorUser?.name}</span></div>
                  <div className="flex items-center gap-2 text-sm text-muted"><CalendarDays size={16} className="text-slate-400" /> {formatDateRange(active.start_date, active.end_date)}</div>
                </div>
                {active.status === INTERNSHIP_STATUS.ONGOING && (
                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-xs text-muted">
                      <span>Progress</span><span>{progress}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-brand-600" style={{ width: progress }} />
                    </div>
                  </div>
                )}
                <Link to="/app/internship" className="btn-secondary btn-sm mt-4">View internship <ArrowRight size={15} /></Link>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={Briefcase}
              title="No active internship yet"
              message="Once your supervisor assigns you to a company you applied to, your placement will appear here."
              action={<Link to="/app/browse" className="btn-primary"><Search size={16} /> Browse companies</Link>}
            />
          )}

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <h2 className="font-semibold text-ink">Recent applications</h2>
              <Link to="/app/applications" className="text-link">View all</Link>
            </div>
            {apps.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">You haven't applied to anything yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {apps.slice(0, 4).map((a) => (
                  <li key={a.application_id} className="flex items-center gap-3 px-5 py-3">
                    <CompanyMark name={a.company?.company_name} size={38} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{a.company?.company_name}</p>
                      <p className="truncate text-xs text-muted">{a.company?.field_of_work} · {formatDate(a.date_applied)}</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-ink">Suggested companies</h2>
            <Link to="/app/browse" className="text-link">See all</Link>
          </div>
          {recommended.length === 0 ? (
            <EmptyState icon={Building2} title="All caught up" message="You've applied to every company." />
          ) : (
            recommended.map((c) => <CompanyCard key={c.company_id} company={c} canApply={!placed && readyToApply(profile)} />)
          )}
        </div>
      </div>
    </div>
  )
}
