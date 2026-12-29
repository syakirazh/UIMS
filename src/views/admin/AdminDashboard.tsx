import Link from 'next/link'
import { ArrowRight, FileCheck2, Layers, Plus } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Avatar, StatusBadge } from '@/components/ui/Primitives'
import { DonutChart } from '@/components/ui/Charts'
import { usePageTitle } from '@/lib/usePageTitle'
import { formatDate, isCancelled } from '../../lib/helpers'
import { APPLICATION_STATUS, INTERNSHIP_STATUS, RESUME_STATUS } from '../../../shared/constants'

export default function AdminDashboard() {
  usePageTitle('Dashboard')
  const { data, queries } = useApp()

  const activeInternships = data.internships.filter((i) => !isCancelled(i))
  const ongoing = data.internships.filter((i) => i.status === INTERNSHIP_STATUS.ONGOING).length
  const completed = data.internships.filter((i) => i.status === INTERNSHIP_STATUS.COMPLETED).length
  const resumesToReview = data.students.filter((s) => s.resume?.status === RESUME_STATUS.SUBMITTED).length

  const statusColors: Record<string, string> = {
    [APPLICATION_STATUS.APPLIED]: '#d97706',
    [APPLICATION_STATUS.UNDER_REVIEW]: 'var(--background-color-brand-600)',
    [APPLICATION_STATUS.APPROVED]: '#16a34a',
    [APPLICATION_STATUS.REJECTED]: '#dc2626',
    [APPLICATION_STATUS.WITHDRAWN]: '#94a3b8',
  }
  const statusLabels: Record<string, string> = {
    [APPLICATION_STATUS.APPLIED]: 'Applied',
    [APPLICATION_STATUS.UNDER_REVIEW]: 'Under review',
    [APPLICATION_STATUS.APPROVED]: 'Approved',
    [APPLICATION_STATUS.REJECTED]: 'Rejected',
    [APPLICATION_STATUS.WITHDRAWN]: 'Withdrawn',
  }
  const appByStatus = Object.values(APPLICATION_STATUS)
    .map((s) => ({
      label: statusLabels[s],
      value: data.applications.filter((a) => a.status === s).length,
      color: statusColors[s],
    }))
    .filter((d) => d.value > 0)

  const byCompany = data.companies
    .map((c) => ({
      label: c.company_name,
      value: data.internships.filter((i) => i.company_id === c.company_id && !isCancelled(i)).length,
    }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 4)

  const maxCompany = Math.max(1, ...byCompany.map((d) => d.value))

  const recentInternships = queries
    .allInternships()
    .filter((i) => !isCancelled(i))
    .sort((a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime())
    .slice(0, 4)

  const kpis = [
    { label: 'Students', value: data.students.length, sub: `${data.staff.length} staff`, to: '/app/users' },
    { label: 'Companies', value: data.companies.length, sub: 'Partner hosts', to: '/app/companies' },
    { label: 'Applications', value: data.applications.length, sub: 'Total submitted', to: '/app/internships' },
    { label: 'Internships', value: activeInternships.length, sub: `${ongoing} ongoing, ${completed} done`, to: '/app/internships' },
  ]

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <Layers size={16} />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold leading-tight tracking-tight text-ink">Admin dashboard</h1>
            <p className="text-xs text-muted">Overview of users, companies, and placements.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {resumesToReview > 0 && (
            <Link
              href="/app/resumes"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100"
            >
              <FileCheck2 size={13} />
              {resumesToReview} resume{resumesToReview === 1 ? '' : 's'} pending
            </Link>
          )}
          <Link href="/app/companies" className="btn-primary btn-sm h-8 px-3 text-xs">
            <Plus size={13} /> Add company
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((item) => (
          <Link
            key={item.label}
            href={item.to}
            className="group rounded-xl border border-line bg-surface px-4 py-3 transition-colors hover:border-gold-500/50"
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

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <section className="rounded-xl border border-line bg-surface px-4 py-3.5 lg:col-span-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink">Applications by status</h2>
            <span className="text-[11px] text-muted">All intakes</span>
          </div>
          <div className="mt-2.5 scale-[0.9] origin-left">
            <DonutChart data={appByStatus} centerValue={data.applications.length} centerLabel="Total" />
          </div>
        </section>

        <section className="rounded-xl border border-line bg-surface px-4 py-3.5 lg:col-span-7">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink">Placements by company</h2>
            <span className="text-[11px] text-muted">Top partners</span>
          </div>
          <div className="mt-3 space-y-2.5">
            {byCompany.length === 0 ? (
              <p className="py-4 text-xs text-muted">No placements recorded yet.</p>
            ) : (
              byCompany.map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="truncate font-medium text-ink">{item.label}</span>
                    <span className="shrink-0 tabular-nums text-muted">{item.value}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-brand-600 transition-all duration-300"
                      style={{ width: `${Math.round((item.value / maxCompany) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line/80 px-4 py-2.5">
          <h2 className="text-sm font-semibold text-ink">Recent placements</h2>
          <Link href="/app/internships" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-gold-600">
            View all <ArrowRight size={12} />
          </Link>
        </div>
        <div className="table-wrap">
          <table className="card-table w-full text-xs">
            <thead>
              <tr className="border-b border-line/80 text-left text-[11px] text-muted">
                <th className="w-10 pl-4 pr-1 py-2 text-center font-medium">#</th>
                <th className="px-4 py-2 font-medium">Student</th>
                <th className="px-3 py-2 font-medium">Company</th>
                <th className="px-3 py-2 font-medium">Supervisor</th>
                <th className="whitespace-nowrap px-3 py-2 font-medium">Start date</th>
                <th className="px-4 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {recentInternships.map((i, idx) => (
                <tr key={i.internship_id} className="transition-colors hover:bg-slate-50/70">
                  <td className="w-10 pl-4 pr-1 py-2 text-center text-[11px] tabular-nums text-muted">{idx + 1}</td>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-2">
                      <Avatar name={i.studentUser?.name} size={26} />
                      <div className="min-w-0 leading-tight">
                        <p className="truncate font-medium text-ink">{i.studentUser?.name}</p>
                        <p className="truncate text-[10px] tabular-nums text-muted">{i.student?.matrix_no}</p>
                      </div>
                    </div>
                  </td>
                  <td data-label="Company" className="px-3 py-2 text-slate-600">{i.company?.company_name}</td>
                  <td data-label="Supervisor" className="whitespace-nowrap px-3 py-2 text-slate-600">{i.supervisorUser?.name}</td>
                  <td data-label="Start date" className="whitespace-nowrap px-3 py-2 tabular-nums text-slate-600">{formatDate(i.start_date)}</td>
                  <td data-label="Status" className="whitespace-nowrap px-4 py-2"><StatusBadge status={i.status} kind="internship" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
