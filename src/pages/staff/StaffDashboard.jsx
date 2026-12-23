import { Link } from 'react-router-dom'
import { ClipboardCheck, Users, Briefcase, Star, Clock } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { StatCard, PageHeader, StatusBadge, EmptyState, Avatar, CompanyMark } from '../../components/ui'
import { formatDate, canEvaluate } from '../../lib/helpers'
import { INTERNSHIP_STATUS } from '../../../shared/constants'

export default function StaffDashboard() {
  const { currentUser, profile, queries } = useApp()
  const staffId = profile.staff_id

  const myStudents = queries.myStudents(staffId)
  const pending = queries.pendingApplicationsForSupervisor(staffId)
  const myInternships = queries.internshipsBySupervisor(staffId)
  const ongoing = myInternships.filter((i) => i.status === INTERNSHIP_STATUS.ONGOING)
  const evalDue = myInternships.filter((i) => canEvaluate(i) && !i.comment)

  return (
    <div className="space-y-6">
      <PageHeader
        tabTitle="Dashboard"
        title={`Welcome, ${currentUser.name.split(' ').slice(0, 2).join(' ')}`}
        subtitle="Review your students' applications, place them, and record evaluations."
      >
        <Link to="/app/applications" className="btn-primary"><ClipboardCheck size={18} /> Review applications</Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Users} label="My students" value={myStudents.length} sub="Under your supervision" accent="brand" to="/app/students" />
        <StatCard icon={ClipboardCheck} label="To review" value={pending.length} sub="Pending applications" accent="amber" to="/app/applications" />
        <StatCard icon={Briefcase} label="Ongoing" value={ongoing.length} sub="Active placements" accent="teal" to="/app/students?show=ongoing" />
        <StatCard icon={Star} label="Evaluations due" value={evalDue.length} sub="Interns to evaluate" accent="violet" to="/app/students?show=evaluate" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <h2 className="font-semibold text-ink">Applications to review</h2>
            <Link to="/app/applications" className="text-link">Review all</Link>
          </div>
          {pending.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">No applications from your students waiting — you're all caught up.</p>
          ) : (
            <ul className="divide-y divide-line">
              {pending.slice(0, 5).map((a) => (
                <li key={a.application_id}>
                  <Link to="/app/applications" className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50">
                  <Avatar name={a.studentUser?.name} size={38} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{a.studentUser?.name}</p>
                    <p className="truncate text-xs text-muted">applied to {a.company?.company_name} · {formatDate(a.date_applied)}</p>
                  </div>
                  <StatusBadge status={a.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <h2 className="font-semibold text-ink">My students</h2>
            <Link to="/app/students" className="text-link">View all</Link>
          </div>
          {myStudents.length === 0 ? (
            <EmptyState icon={Users} title="No students yet" message="Add students to your supervision from the My Students page." />
          ) : (
            <ul className="divide-y divide-line">
              {myStudents.slice(0, 5).map((s) => (
                <li key={s.student_id}>
                  <Link to="/app/students" className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50">
                  <Avatar name={s.user?.name} size={38} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{s.user?.name}</p>
                    <p className="truncate text-xs text-muted">{s.course}</p>
                  </div>
                  {s.internship ? (
                    <span className="inline-flex items-center gap-1.5">
                      <CompanyMark name={s.internship.company?.company_name} size={26} rounded="rounded" />
                      <StatusBadge status={s.internship.status} kind="internship" />
                    </span>
                  ) : s.pendingApps > 0 ? (
                    <span className="badge bg-amber-100 text-amber-800"><Clock size={12} /> {s.pendingApps} to review</span>
                  ) : (
                    <span className="badge bg-slate-100 text-slate-600">No placement</span>
                  )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
