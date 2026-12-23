import { useState } from 'react'
import { GraduationCap, CheckCircle2, Eye, Minus } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, StatusBadge, EmptyState, Avatar } from '../../components/ui'
import FilterTabs from '../../components/FilterTabs'
import InternshipFeedback from '../../components/InternshipFeedback'
import { Modal } from '../../components/Modal'
import SearchBox from '../../components/SearchBox'
import { formatDateRange, matchesSearch } from '../../lib/helpers'
import { INTERNSHIP_STATUS } from '../../../shared/constants'

const TABS = [
  { key: 'all', label: 'All' },
  { key: INTERNSHIP_STATUS.ONGOING, label: 'Ongoing' },
  { key: INTERNSHIP_STATUS.COMPLETED, label: 'Completed' },
  { key: INTERNSHIP_STATUS.PENDING, label: 'Pending' },
  { key: INTERNSHIP_STATUS.TERMINATED, label: 'Cancelled' },
]

function Tick({ on }) {
  return (
    <span className="inline-flex">
      {on ? <CheckCircle2 size={16} className="text-emerald-600" /> : <Minus size={16} className="text-slate-400" />}
      <span className="sr-only">{on ? 'Yes' : 'No'}</span>
    </span>
  )
}

export default function AdminInternships() {
  const { queries } = useApp()
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null) // internship whose feedback is being read
  const found = queries.allInternships().filter((i) => matchesSearch(
    q, i.studentUser?.name, i.student?.matrix_no, i.company?.company_name, i.company?.field_of_work, i.supervisorUser?.name,
  ))
  const inTab = (k) => (k === 'all' ? found : found.filter((i) => i.status === k))
  const filtered = inTab(tab)

  return (
    <div className="space-y-6">
      <PageHeader title="Internships" subtitle="Every placement across the university." icon={GraduationCap} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs value={tab} onChange={setTab} tabs={TABS.map((t) => ({ ...t, count: inTab(t.key).length }))} />
        <SearchBox value={q} onChange={setQ} label="Search internships" placeholder="Name, matrix no., company…" className="sm:w-72" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={GraduationCap} title="No internships found" message="Try a different filter or search term." />
      ) : (
        <div className="card overflow-hidden">
          <div className="table-wrap">
            <table className="card-table w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
                  <th className="px-5 py-3 font-semibold">Student</th>
                  <th className="px-5 py-3 font-semibold">Company</th>
                  <th className="px-5 py-3 font-semibold">Supervisor</th>
                  <th className="px-5 py-3 font-semibold">Period</th>
                  <th className="px-2 py-3 text-center font-semibold" title="The supervisor has evaluated this internship">Evaluated</th>
                  <th className="px-2 py-3 text-center font-semibold" title="The student has reviewed the company">Reviewed</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="py-3 pr-3"><span className="sr-only">Feedback</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((i) => (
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
                    <td data-label="Company" className="px-5 py-3">
                      <div>
                        <p className="font-medium text-ink">{i.company?.company_name}</p>
                        <p className="text-xs text-muted">{i.company?.field_of_work}</p>
                      </div>
                    </td>
                    <td data-label="Supervisor" className="px-5 py-3 text-slate-600">{i.supervisorUser?.name}</td>
                    <td data-label="Period" className="px-5 py-3 text-slate-600">{formatDateRange(i.start_date, i.end_date)}</td>
                    <td data-label="Evaluated" className="px-2 py-3 text-center"><Tick on={!!i.comment} /></td>
                    <td data-label="Reviewed" className="px-2 py-3 text-center"><Tick on={!!i.review} /></td>
                    <td data-label="Status" className="px-5 py-3"><StatusBadge status={i.status} kind="internship" /></td>
                    <td className="py-3 pr-3 text-right">
                      {(i.comment || i.review) && (
                        <button type="button" onClick={() => setOpen(i)} className="btn-ghost btn-sm" aria-label={`Read feedback for ${i.studentUser?.name}`}><Eye size={14} /> Read</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={!!open}
        onClose={() => setOpen(null)}
        title="Evaluation and review"
        description={open ? `${open.studentUser?.name} · ${open.company?.company_name}` : ''}
        size="lg"
        footer={<button type="button" onClick={() => setOpen(null)} className="btn-secondary">Close</button>}
      >
        {open && <InternshipFeedback intn={open} evaluationTitle={`Evaluation by ${open.supervisorUser?.name}`} />}
      </Modal>
    </div>
  )
}
