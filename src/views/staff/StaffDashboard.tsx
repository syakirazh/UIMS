import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ClipboardCheck, Clock, Layers, MessageSquare, Users } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Avatar, CompanyMark, StatusBadge } from '@/components/ui/Primitives'
import StudentModal from '@/components/students/StudentModal'
import { usePageTitle } from '@/lib/usePageTitle'
import { formatDate, canEvaluate } from '../../lib/helpers'
import { INTERNSHIP_STATUS } from '../../../shared/constants'

export default function StaffDashboard() {
  usePageTitle('Dashboard')
  const { currentUser, profile, queries } = useApp()
  const [profileOf, setProfileOf] = useState<any>(null)
  const staffId = profile.staff_id

  const myStudents = queries.myStudents(staffId)
  const pending = queries.pendingApplicationsForSupervisor(staffId)
  const myInternships = queries.internshipsBySupervisor(staffId)
  const ongoing = myInternships.filter((i) => i.status === INTERNSHIP_STATUS.ONGOING)
  const evalDue = myInternships.filter((i) => canEvaluate(i) && !i.comment)

  const kpis = [
    { label: 'My students', value: myStudents.length, sub: 'Supervised', to: '/app/students' },
    { label: 'To review', value: pending.length, sub: 'Pending apps', to: '/app/applications' },
    { label: 'Ongoing', value: ongoing.length, sub: 'Active', to: '/app/students?show=ongoing' },
    { label: 'Evaluations due', value: evalDue.length, sub: 'Pending', to: '/app/students?show=evaluate' },
  ]

  const firstName = currentUser.name.split(' ').slice(0, 2).join(' ')

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <Layers size={16} />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold leading-tight tracking-tight text-ink">
              Welcome, {firstName}
            </h1>
            <p className="text-xs text-muted">Review applications, supervise students, and record evaluations.</p>
          </div>
        </div>

        <Link href="/app/applications" className="btn-primary btn-sm h-8 px-3 text-xs">
          <ClipboardCheck size={13} /> Review applications
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((item) => (
          <Link
            key={item.label}
            href={item.to}
            className="rounded-xl border border-line bg-surface px-4 py-3 transition-colors hover:border-gold-500/50"
          >
            <p className="text-xs font-medium text-muted">{item.label}</p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="font-display text-2xl font-bold tabular-nums leading-none text-ink">
                {item.value}
              </span>
              <span className="truncate text-[11px] text-muted">{item.sub}</span>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line/80 px-4 py-2.5">
            <h2 className="text-sm font-semibold text-ink">Applications to review</h2>
            <Link href="/app/applications" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-gold-600">
              Review all <ArrowRight size={12} />
            </Link>
          </div>
          {pending.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-muted">No pending applications from your students.</p>
          ) : (
            <ul className="divide-y divide-line/60">
              {pending.slice(0, 6).map((a) => (
                <li key={a.application_id}>
                  <Link href="/app/applications" className="flex items-center gap-2.5 px-4 py-2.5 transition-colors hover:bg-slate-50/70">
                    <Avatar name={a.studentUser?.name} size={28} />
                    <div className="min-w-0 flex-1 leading-[1.15]">
                      <p className="truncate text-xs font-medium text-ink">{a.studentUser?.name}</p>
                      <p className="truncate text-[11px] text-muted">
                        {a.company?.company_name} <span className="ml-1 tabular-nums">{formatDate(a.date_applied)}</span>
                      </p>
                    </div>
                    <StatusBadge status={a.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line/80 px-4 py-2.5">
            <h2 className="text-sm font-semibold text-ink">My students</h2>
            <Link href="/app/students" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-gold-600">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          {myStudents.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <Users size={18} className="mx-auto text-muted/60" />
              <p className="mt-2 text-xs font-medium text-ink">No students assigned yet</p>
              <p className="mt-0.5 text-[11px] text-muted">Students assigned to you will appear here.</p>
            </div>
          ) : (
            <ul className="divide-y divide-line/60">
              {myStudents.slice(0, 6).map((s) => (
                <li key={s.student_id}>
                  <div className="flex items-center gap-2.5 px-4 py-2.5 transition-colors hover:bg-slate-50/70">
                    <button
                      type="button"
                      onClick={() => setProfileOf(s)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                    >
                      <Avatar name={s.user?.name} size={28} />
                      <div className="min-w-0 flex-1 leading-[1.15]">
                        <p className="truncate text-xs font-medium text-ink">{s.user?.name}</p>
                        <p className="truncate text-[11px] text-muted">{s.course}</p>
                      </div>
                    </button>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Link
                        href={`/app/messages?student=${encodeURIComponent(s.user_id)}`}
                        title={`Message ${s.user?.name}`}
                        aria-label={`Message ${s.user?.name}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-line bg-surface text-muted transition-colors hover:border-gold-500/60 hover:text-ink"
                      >
                        <MessageSquare size={12} />
                      </Link>
                      {s.internship ? (
                        <span className="inline-flex items-center gap-1.5">
                          <CompanyMark name={s.internship.company?.company_name} size={22} rounded="rounded" />
                          <StatusBadge status={s.internship.status} kind="internship" />
                        </span>
                      ) : s.pendingApps > 0 ? (
                        <Link
                          href="/app/applications"
                          className="badge bg-amber-50 text-amber-800 transition-colors hover:bg-amber-100"
                        >
                          <Clock size={11} /> {s.pendingApps} to review
                        </Link>
                      ) : (
                        <span className="badge bg-slate-100 text-slate-600">No placement</span>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <StudentModal student={profileOf} onClose={() => setProfileOf(null)} />
    </div>
  )
}
