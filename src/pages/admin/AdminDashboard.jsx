import { Link } from 'react-router-dom'
import { Building2, GraduationCap, Briefcase, FileText, Layers, Plus, ArrowRight, FileCheck2 } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { StatCard, PageHeader, StatusBadge, Avatar } from '../../components/ui'
import { DonutChart, BarList } from '../../components/Charts'
import { formatDate, isCancelled } from '../../lib/helpers'
import { APPLICATION_STATUS, INTERNSHIP_STATUS, RESUME_STATUS } from '../../../shared/constants'

export default function AdminDashboard() {
  const { counted: data, queries } = useApp()

  const ongoing = data.internships.filter((i) => i.status === INTERNSHIP_STATUS.ONGOING).length
  const completed = data.internships.filter((i) => i.status === INTERNSHIP_STATUS.COMPLETED).length

  const resumesToReview = data.students.filter((s) => s.resume?.status === RESUME_STATUS.SUBMITTED).length

  const statusColors = {
    [APPLICATION_STATUS.APPLIED]: '#d97706',
    [APPLICATION_STATUS.UNDER_REVIEW]: 'var(--background-color-brand-600)',
    [APPLICATION_STATUS.APPROVED]: '#16a34a',
    [APPLICATION_STATUS.REJECTED]: '#dc2626',
    [APPLICATION_STATUS.WITHDRAWN]: '#94a3b8',
  }
  const statusLabels = {
    [APPLICATION_STATUS.APPLIED]: 'Applied',
    [APPLICATION_STATUS.UNDER_REVIEW]: 'Under review',
    [APPLICATION_STATUS.APPROVED]: 'Approved',
    [APPLICATION_STATUS.REJECTED]: 'Rejected',
    [APPLICATION_STATUS.WITHDRAWN]: 'Withdrawn',
  }
  const appByStatus = Object.values(APPLICATION_STATUS)
    .map((s) => ({ label: statusLabels[s], value: data.applications.filter((a) => a.status === s).length, color: statusColors[s] }))
    .filter((d) => d.value > 0)

  const byCompany = data.companies
    .map((c) => ({ label: c.company_name, value: data.internships.filter((i) => i.company_id === c.company_id && !isCancelled(i)).length }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 6)

  const recentInternships = queries.allInternships().filter((i) => !isCancelled(i))
    .sort((a, b) => new Date(b.start_date) - new Date(a.start_date)).slice(0, 5)

  return (
    <div className="space-y-6">
      <PageHeader tabTitle="Dashboard" title="Admin dashboard" subtitle="System-wide overview of users, companies, and placements." icon={Layers}>
        <Link to="/app/companies" className="btn-primary"><Plus size={18} /> Add company</Link>
      </PageHeader>

      {resumesToReview > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-3">
          <p className="flex items-center gap-2 text-sm font-medium text-amber-900">
            <FileCheck2 size={18} className="shrink-0" /> {resumesToReview} resume{resumesToReview === 1 ? '' : 's'} waiting for review
          </p>
          <Link to="/app/resumes" className="btn-secondary btn-sm">Review <ArrowRight size={14} /></Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={GraduationCap} label="Students" value={data.students.length} sub={`${data.staff.length} staff · ${data.users.length} users`} accent="brand" to="/app/users" />
        <StatCard icon={Building2} label="Companies" value={data.companies.length} sub="Registered partners" accent="teal" to="/app/companies" />
        <StatCard icon={FileText} label="Applications" value={data.applications.length} sub="Submitted by students" accent="violet" />
        <StatCard icon={Briefcase} label="Internships" value={data.internships.filter((i) => !isCancelled(i)).length} sub={`${ongoing} ongoing · ${completed} completed`} accent="emerald" to="/app/internships" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-semibold text-ink">Applications by status</h2>
          <p className="text-sm text-muted">Across all intakes</p>
          <div className="mt-5">
            <DonutChart data={appByStatus} centerValue={data.applications.length} centerLabel="Total applications" />
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-semibold text-ink">Placements by company</h2>
          <p className="text-sm text-muted">Internships hosted per partner</p>
          <div className="mt-5">
            <BarList data={byCompany} />
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="font-semibold text-ink">Recent placements</h2>
          <Link to="/app/internships" className="text-link">View all <ArrowRight size={14} className="inline" /></Link>
        </div>
        <div className="table-wrap">
          <table className="card-table w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
                <th className="px-5 py-3 font-semibold">Student</th>
                <th className="px-5 py-3 font-semibold">Company</th>
                <th className="px-5 py-3 font-semibold">Supervisor</th>
                <th className="px-5 py-3 font-semibold">Start date</th>
                <th className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {recentInternships.map((i) => (
                <tr key={i.internship_id} className="transition-colors hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={i.studentUser?.name} size={32} />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">{i.studentUser?.name}</p>
                        <p className="truncate text-xs text-muted">{i.student?.matrix_no}</p>
                      </div>
                    </div>
                  </td>
                  <td data-label="Company" className="px-5 py-3 text-slate-600">{i.company?.company_name}</td>
                  <td data-label="Supervisor" className="px-5 py-3 text-slate-600">{i.supervisorUser?.name}</td>
                  <td data-label="Start date" className="px-5 py-3 text-slate-600">{formatDate(i.start_date)}</td>
                  <td data-label="Status" className="px-5 py-3"><StatusBadge status={i.status} kind="internship" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
