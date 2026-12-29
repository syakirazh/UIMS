import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, MapPin, User, Mail, Globe, Users2, Briefcase, FileText, Building2, Layers, Pencil,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { StatusBadge, EmptyState, Avatar, InfoRow, CompanyMark } from '../../components/ui'
import CompanyFormModal from '../../components/CompanyFormModal'
import ConfirmModal from '../../components/ConfirmModal'
import DemoBadge from '../../components/DemoBadge'
import { useToast } from '../../components/Toast'
import { formatDate, formatDateRange, isCancelled, websiteUrl } from '../../lib/helpers'
import { usePageTitle } from '../../lib/usePageTitle'

export default function CompanyDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { data, lookups, queries, actions, currentUser } = useApp()
  const [editing, setEditing] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const company = lookups.companyById(id)
  usePageTitle(company?.company_name || 'Company not found')

  if (!company) {
    return <EmptyState icon={Building2} title="Company not found" action={<Link to="/app/companies" className="btn-primary">Back to companies</Link>} />
  }

  const applications = queries.applicationsForCompany(id).sort((a, b) => new Date(b.date_applied) - new Date(a.date_applied))
  const interns = queries.internshipsAtCompany(id).filter((i) => !isCancelled(i))
  // A demo account only receives demo administrators, so a real company's registrar is not among them
  const editable = !currentUser?.is_demo || data.administrators.some((a) => a.admin_id === company.registered_by)

  const askRemove = () => {
    const reason = queries.companyLockReason(id)
    if (reason) return toast(reason, 'error')
    setEditing(false)
    setConfirm({
      title: `Remove ${company.company_name}?`,
      message: `Students will no longer see this company. ${queries.hasDemoRecords(id) ? 'Demo accounts have applied here, and those records are deleted too. ' : ''}This can't be undone.`,
      label: 'Remove company',
      danger: true,
      run: async () => {
        const res = await actions.removeCompany(id)
        if (!res.ok) return toast(res.error, 'error')
        toast(`${company.company_name} removed.`, 'info')
        navigate('/app/companies')
      },
    })
  }

  return (
    <div className="space-y-6">
      <Link to="/app/companies" className="max-sm:min-h-10 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} /> All companies</Link>

      <div className="card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <CompanyMark name={company.company_name} size={64} />
          <div className="flex-1">
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold text-ink">{company.company_name} <DemoBadge of={queries.enrichCompany(company)} /></h1>
            <p className="text-muted">{company.field_of_work}</p>
          </div>
          {editable
            ? <button onClick={() => setEditing(true)} className="btn-secondary self-start"><Pencil size={16} /> Edit company</button>
            : <p className="max-w-56 self-start text-sm text-muted">A demo administrator can only change companies registered from a demo account.</p>}
        </div>
        {company.description && <p className="mt-4 border-t border-line pt-4 text-slate-600">{company.description}</p>}
        <div className="mt-4 grid gap-x-8 gap-y-1 border-t border-line pt-4 sm:grid-cols-2">
          <InfoRow icon={MapPin} label="Location" value={company.address || '—'} />
          <InfoRow icon={User} label="Contact" value={company.contact_person || '—'} />
          <InfoRow icon={Mail} label="Email" value={company.email} />
          <InfoRow icon={Globe} label="Website" value={company.website ? <a href={websiteUrl(company.website)} target="_blank" rel="noreferrer" className="break-all text-brand-700 hover:underline">{company.website}</a> : '—'} />
          <InfoRow icon={Users2} label="Size" value={company.size || '—'} />
          <InfoRow icon={Layers} label="Intake slots" value={`${queries.slotsLeft(id)} of ${company.openings} left`} />
        </div>
      </div>

      {/* Applications */}
      <div className="card overflow-hidden">
        <div className="border-b border-line px-5 py-3">
          <h2 className="flex items-center gap-2 font-semibold text-ink"><FileText size={18} className="text-brand-600" /> Applications ({applications.length})</h2>
        </div>
        {applications.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">No applications yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {applications.map((a) => (
              <li key={a.application_id} className="flex items-center gap-3 px-5 py-3">
                <Avatar name={a.studentUser?.name} size={38} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{a.studentUser?.name}</p>
                  <p className="truncate text-xs text-muted">{a.student?.course} · Applied {formatDate(a.date_applied)}</p>
                </div>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Interns */}
      <div className="card overflow-hidden">
        <div className="border-b border-line px-5 py-3">
          <h2 className="flex items-center gap-2 font-semibold text-ink"><Briefcase size={18} className="text-teal-600" /> Interns ({interns.length})</h2>
        </div>
        {interns.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">No interns placed here yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {interns.map((i) => (
              <li key={i.internship_id} className="flex items-center gap-3 px-5 py-3">
                <Avatar name={i.studentUser?.name} size={38} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{i.studentUser?.name}</p>
                  <p className="truncate text-xs text-muted">Supervisor: {i.supervisorUser?.name} · {formatDateRange(i.start_date, i.end_date)}</p>
                </div>
                <StatusBadge status={i.status} kind="internship" />
              </li>
            ))}
          </ul>
        )}
      </div>

      <CompanyFormModal open={editing} company={company} onClose={() => setEditing(false)} onRemove={askRemove} />
      <ConfirmModal confirm={confirm} onClose={() => setConfirm(null)} />
    </div>
  )
}
