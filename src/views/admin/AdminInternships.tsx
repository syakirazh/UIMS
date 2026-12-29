import { useState } from 'react'
import { GraduationCap, CheckCircle2, Eye, Minus, Download, FileText } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { buildPlacementsCsv, triggerCsvDownload } from '@/lib/adminReports'
import { openPlacementConfirmationLetter } from '@/lib/placementLetterGenerator'
import { PageHeader, StatusBadge, EmptyState, Avatar } from '@/components/ui/Primitives'
import FilterTabs from '@/components/ui/FilterTabs'
import InternshipFeedback from '@/components/students/InternshipFeedback'
import { Modal } from '@/components/ui/Modal'
import SearchBox from '@/components/ui/SearchBox'
import SessionFilter, { recordInSession } from '@/components/ui/SessionFilter'
import type { IntakeSession } from '@/lib/api'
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
  const [sessionId, setSessionId] = useState('')
  const [activeSession, setActiveSession] = useState<IntakeSession | null>(null)
  const [open, setOpen] = useState(null) // internship whose feedback is being read
  const found = queries.allInternships()
    .filter((i) => recordInSession(i, activeSession))
    .filter((i) => matchesSearch(
      q, i.studentUser?.name, i.student?.matrix_no, i.company?.company_name, i.company?.field_of_work, i.supervisorUser?.name,
    ))
  const inTab = (k) => (k === 'all' ? found : found.filter((i) => i.status === k))
  const filtered = inTab(tab)

  const exportCsv = () => {
    const csv = buildPlacementsCsv(filtered.map((i: any) => ({
      studentName: i.studentUser?.name || '',
      matrixNo: i.student?.matrix_no || '',
      course: i.student?.course || '',
      cgpa: i.student?.cgpa == null ? '' : String(i.student.cgpa),
      companyName: i.company?.company_name || '',
      supervisorName: i.supervisorUser?.name || '',
      status: i.status,
      startDate: i.start_date,
      endDate: i.end_date,
    })))
    triggerCsvDownload(`uims-placements-${new Date().toISOString().slice(0, 10)}.csv`, csv)
  }

  const sendLetter = (i: any) => {
    openPlacementConfirmationLetter({
      referenceNo: `UIMS/${new Date().getFullYear()}/${String(i.internship_id).replace(/[^a-z0-9]/gi, '').toUpperCase()}`,
      studentName: i.studentUser?.name || '',
      matrixNo: i.student?.matrix_no || '',
      course: i.student?.course || '',
      companyName: i.company?.company_name || '',
      companyAddress: i.company?.address || '',
      supervisorName: i.supervisorUser?.name || '',
      startDate: i.start_date,
      endDate: i.end_date,
    })
  }

  return (
    <div className="flex h-[calc(100svh-7.5rem)] min-h-[460px] flex-col gap-3 lg:h-[calc(100svh-3.5rem)]">
      <div className="shrink-0">
        <PageHeader title="Internships" subtitle="Every placement across the university." icon={GraduationCap}>
          <button type="button" onClick={exportCsv} className="btn-secondary btn-sm h-8 px-3 text-xs"><Download size={13} /> Export CSV</button>
        </PageHeader>
      </div>

      <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs value={tab} onChange={setTab} tabs={TABS.map((t) => ({ ...t, count: inTab(t.key).length }))} />
        <div className="flex flex-wrap items-center gap-2">
          <SessionFilter value={sessionId} onChange={(id, s) => { setSessionId(id); setActiveSession(s) }} />
          <SearchBox value={q} onChange={setQ} label="Search internships" placeholder="Name, matrix no., company..." className="sm:w-56" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={GraduationCap} title="No internships found" message="Try a different filter or search term." />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)]">
          <div className="table-wrap flex-1 overflow-y-auto">
            <table className="card-table w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="w-10 pl-4 pr-1 py-2.5 text-center font-medium">#</th>
                  <th className="px-4 py-2.5 font-medium">Student</th>
                  <th className="px-3.5 py-2.5 font-medium">Company</th>
                  <th className="px-3.5 py-2.5 font-medium">Supervisor</th>
                  <th className="whitespace-nowrap px-3.5 py-2.5 font-medium">Period</th>
                  <th className="px-2 py-2.5 text-center font-medium" title="The supervisor has evaluated this internship">Evaluated</th>
                  <th className="px-2 py-2.5 text-center font-medium" title="The student has reviewed the company">Reviewed</th>
                  <th className="px-3.5 py-2.5 font-medium">Status</th>
                  <th className="py-2.5 pr-3"><span className="sr-only">Feedback</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((i, idx) => (
                  <tr key={i.internship_id} className="transition-colors hover:bg-slate-50">
                    <td className="w-10 pl-4 pr-1 py-2.5 text-center text-xs tabular-nums text-muted">{idx + 1}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={i.studentUser?.name} size={32} />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">{i.studentUser?.name}</p>
                          <p className="truncate text-xs tabular-nums text-muted">{i.student?.matrix_no}</p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Company" className="px-3.5 py-2.5">
                      <div>
                        <p className="font-medium text-ink">{i.company?.company_name}</p>
                        <p className="text-xs text-muted">{i.company?.field_of_work}</p>
                      </div>
                    </td>
                    <td data-label="Supervisor" className="whitespace-nowrap px-3.5 py-2.5 text-xs text-slate-600">{i.supervisorUser?.name}</td>
                    <td data-label="Period" className="whitespace-nowrap px-3.5 py-2.5 text-xs tabular-nums text-slate-600">{formatDateRange(i.start_date, i.end_date)}</td>
                    <td data-label="Evaluated" className="px-2 py-2.5 text-center"><Tick on={!!i.comment} /></td>
                    <td data-label="Reviewed" className="px-2 py-2.5 text-center"><Tick on={!!i.review} /></td>
                    <td data-label="Status" className="whitespace-nowrap px-3.5 py-2.5"><StatusBadge status={i.status} kind="internship" /></td>
                    <td className="py-2.5 pr-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {(i.comment || i.review) && (
                          <button type="button" onClick={() => setOpen(i)} className="btn-ghost btn-sm" aria-label={`Read feedback for ${i.studentUser?.name}`}><Eye size={14} /> Read</button>
                        )}
                        {i.status !== INTERNSHIP_STATUS.TERMINATED && (
                          <button type="button" onClick={() => sendLetter(i)} className="btn-ghost btn-sm" aria-label={`Placement letter for ${i.studentUser?.name}`}><FileText size={14} /> Letter</button>
                        )}
                      </div>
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
