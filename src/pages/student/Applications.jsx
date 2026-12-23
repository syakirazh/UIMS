import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Search, Calendar, MessageSquare, Trash2, ChevronRight } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, StatusBadge, EmptyState, CompanyMark } from '../../components/ui'
import FilterTabs from '../../components/FilterTabs'
import ConfirmModal from '../../components/ConfirmModal'
import { useToast } from '../../components/Toast'
import { formatDate } from '../../lib/helpers'
import { APPLICATION_STATUS } from '../../../shared/constants'

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'In progress' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Closed' },
]

const matchesTab = (status, tab) => {
  if (tab === 'all') return true
  if (tab === 'pending') return status === APPLICATION_STATUS.APPLIED || status === APPLICATION_STATUS.UNDER_REVIEW
  if (tab === 'approved') return status === APPLICATION_STATUS.APPROVED
  if (tab === 'rejected') return status === APPLICATION_STATUS.REJECTED || status === APPLICATION_STATUS.WITHDRAWN
  return true
}

export default function Applications() {
  const { profile, queries, actions } = useApp()
  const toast = useToast()
  const [tab, setTab] = useState('all')
  const [confirm, setConfirm] = useState(null)

  const apps = queries.applicationsByStudent(profile.student_id)
  const filtered = apps.filter((a) => matchesTab(a.status, tab))

  const withdraw = (a) => setConfirm({
    title: 'Withdraw this application?',
    message: `Your application to ${a.company?.company_name} will be closed. To be considered again, you would need to send a new one.`,
    label: 'Withdraw application',
    danger: true,
    run: async () => {
      const res = await actions.withdrawApplication(a.application_id)
      toast(res.ok ? 'Application withdrawn.' : res.error, res.ok ? 'info' : 'error')
    },
  })

  const canWithdraw = (s) => s === APPLICATION_STATUS.APPLIED || s === APPLICATION_STATUS.UNDER_REVIEW

  return (
    <div className="space-y-6">
      <PageHeader title="My applications" subtitle="Track the status of every company you've applied to." icon={FileText}>
        <Link to="/app/browse" className="btn-primary"><Search size={18} /> Find more</Link>
      </PageHeader>

      <FilterTabs value={tab} onChange={setTab} tabs={TABS.map((t) => ({ ...t, count: apps.filter((a) => matchesTab(a.status, t.key)).length }))} />

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Nothing here yet"
          message="When you apply to companies, they'll show up here so you can track each decision."
          action={<Link to="/app/browse" className="btn-primary">Browse companies</Link>}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => (
            <div key={a.application_id} className="card p-5">
              <div className="flex items-start gap-4">
                <CompanyMark name={a.company?.company_name} size={48} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <Link to={`/app/company/${a.company_id}`} className="font-semibold text-ink hover:text-brand-700">
                        {a.company?.company_name}
                      </Link>
                      <p className="text-sm text-muted">{a.company?.field_of_work}</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                    <Calendar size={13} /> Applied {formatDate(a.date_applied)}
                  </p>
                  {a.motivation && (
                    <p className="mt-2 line-clamp-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">{a.motivation}</p>
                  )}
                  {a.review_note && !canWithdraw(a.status) && (
                    <p className="mt-2 flex items-start gap-2 text-sm text-slate-600">
                      <MessageSquare size={15} className="mt-0.5 shrink-0 text-slate-400" />
                      <span><span className="font-medium text-ink">{a.status === APPLICATION_STATUS.WITHDRAWN ? 'Note:' : 'Supervisor:'}</span> {a.review_note}</span>
                    </p>
                  )}
                  <div className="mt-3 flex items-center gap-3">
                    <Link to={`/app/company/${a.company_id}`} className="text-link inline-flex items-center gap-1">
                      View company <ChevronRight size={15} />
                    </Link>
                    {canWithdraw(a.status) && (
                      <button onClick={() => withdraw(a)} className="inline-flex items-center gap-1 text-sm font-medium text-red-600 hover:text-red-700 cursor-pointer">
                        <Trash2 size={14} /> Withdraw
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal confirm={confirm} onClose={() => setConfirm(null)} />
    </div>
  )
}
