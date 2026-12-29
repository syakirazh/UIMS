import { useState } from 'react'
import { CheckCircle2, Eye, FileCheck2, Inbox, RotateCcw } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, Avatar, StatusBadge, EmptyState } from '@/components/ui/Primitives'
import FilterTabs from '@/components/ui/FilterTabs'
import { Modal } from '@/components/ui/Modal'
import { ResumePreview } from '@/components/students/ResumeViewer'
import BusyButton from '@/components/ui/BusyButton'
import { TextArea } from '@/components/ui/Form'
import SearchBox from '@/components/ui/SearchBox'
import { useToast } from '@/components/ui/Toast'
import { cn, formatDate, formatFileSize, matchesSearch } from '../../lib/helpers'
import { RESUME_STATUS } from '../../../shared/constants'

const TABS = [
  { key: RESUME_STATUS.SUBMITTED, label: 'To review' },
  { key: RESUME_STATUS.REJECTED, label: 'Needs changes' },
  { key: RESUME_STATUS.APPROVED, label: 'Approved' },
  { key: 'none', label: 'Not submitted' },
]

export default function Resumes() {
  const { data, lookups, actions } = useApp()
  const toast = useToast()
  const [tab, setTab] = useState(RESUME_STATUS.SUBMITTED)
  const [search, setSearch] = useState('')
  const [student, setStudent] = useState(null) // whose resume is open
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const nameOf = (s) => lookups.userById(s.user_id)?.name
  const inTab = (key) => data.students.filter((s) =>
    (s.resume?.status || 'none') === key && matchesSearch(search, nameOf(s), s.matrix_no, s.course, s.resume?.file_name))
  const list = inTab(tab)
  const reviewing = student?.resume.status === RESUME_STATUS.SUBMITTED

  const open = (s) => { setStudent(s); setNote(''); setError('') }
  const close = () => setStudent(null)

  const decide = async (approved) => {
    const res = await actions.reviewResume(student.student_id, student.resume, { approved, note })
    if (!res.ok) return setError(res.error)
    const next = student.supervisor_id ? 'can apply to companies.' : 'still needs a supervisor before applying.'
    toast(approved ? `Resume approved. ${nameOf(student)} ${next}` : `${nameOf(student)} was asked to resubmit.`, approved ? 'success' : 'info')
    close()
  }

  return (
    <div className="flex h-[calc(100svh-7.5rem)] min-h-[460px] flex-col gap-3 lg:h-[calc(100svh-3.5rem)]">
      <div className="shrink-0">
        <PageHeader title="Resumes" subtitle="Approve student resumes before they apply to companies." icon={FileCheck2} />
      </div>

      <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs value={tab} onChange={setTab} tabs={TABS.map((t) => ({ ...t, count: inTab(t.key).length }))} />
        <SearchBox value={search} onChange={setSearch} label="Search resumes" placeholder="Name, matrix no., course..." className="sm:w-64" />
      </div>

      {list.length === 0 && search.trim() ? (
        <EmptyState icon={Inbox} title="No matches" message={`Nobody in this group matches “${search.trim()}”.`}
          action={<button onClick={() => setSearch('')} className="btn-secondary btn-sm">Clear search</button>} />
      ) : list.length === 0 ? (
        <EmptyState icon={Inbox} title={tab === RESUME_STATUS.SUBMITTED ? 'No resumes to review' : 'Nothing here'}
          message={tab === RESUME_STATUS.SUBMITTED ? 'New submissions from students will appear here.' : 'No students are in this group right now.'} />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)]">
          <div className="table-wrap flex-1 overflow-y-auto">
            <table className="card-table w-full text-xs">
              <thead>
                <tr className="border-b border-line/80 text-left text-[11px] text-muted">
                  <th className="w-10 pl-4 pr-1 py-2 text-center font-medium">#</th>
                  <th className="px-4 py-2 font-medium">Student</th>
                  <th className="px-3 py-2 font-medium">Course</th>
                  <th className="px-3 py-2 font-medium">File</th>
                  <th className="whitespace-nowrap px-3 py-2 font-medium">Submitted</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="py-2 pr-4"><span className="sr-only">Action</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {list.map((s, idx) => (
                  <tr key={s.student_id} className="transition-colors hover:bg-slate-50/70">
                    <td className="w-10 pl-4 pr-1 py-2.5 text-center text-[11px] tabular-nums text-muted">{idx + 1}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={nameOf(s)} size={28} />
                        <div className="min-w-0 leading-tight">
                          <p className="truncate font-medium text-ink">{nameOf(s)}</p>
                          <p className="truncate text-[10px] tabular-nums text-muted">{s.matrix_no}</p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Course" className="px-3 py-2.5 text-slate-600">{s.course}</td>
                    <td data-label="File" className="px-3 py-2.5">
                      {s.resume ? (
                        <div className="min-w-0 leading-tight">
                          <p className="truncate font-medium text-ink">{s.resume.file_name}</p>
                          <p className="text-[10px] tabular-nums text-muted">{formatFileSize(s.resume.size)}</p>
                        </div>
                      ) : (
                        <span className="text-muted">-</span>
                      )}
                    </td>
                    <td data-label="Submitted" className="whitespace-nowrap px-3 py-2.5 tabular-nums text-slate-600">
                      {s.resume ? formatDate(s.resume.date_submitted) : '-'}
                    </td>
                    <td data-label="Status" className="whitespace-nowrap px-3 py-2.5">
                      {s.resume ? <StatusBadge status={s.resume.status} kind="resume" /> : <span className="text-muted">None</span>}
                    </td>
                    <td className="py-2.5 pr-4 text-right">
                      {s.resume && (
                        <button
                          onClick={() => open(s)}
                          className={cn('btn-sm h-7 px-2.5 text-xs', tab === RESUME_STATUS.SUBMITTED ? 'btn-primary' : 'btn-secondary')}
                        >
                          <Eye size={12} /> {tab === RESUME_STATUS.SUBMITTED ? 'Review' : 'View'}
                        </button>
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
        open={!!student}
        onClose={close}
        title={reviewing ? 'Review resume' : 'Resume'}
        description={student ? `${nameOf(student)} - ${student.course}` : ''}
        size="xl"
        footer={reviewing ? (
          <>
            <BusyButton onClick={() => decide(false)} className="btn-danger btn-sm"><RotateCcw size={14} /> Ask to resubmit</BusyButton>
            <BusyButton onClick={() => decide(true)} className="btn-cta btn-sm"><CheckCircle2 size={14} /> Approve</BusyButton>
          </>
        ) : <button onClick={close} className="btn-secondary btn-sm">Close</button>}
      >
        {student && (
          <div className="space-y-4">
            <ResumePreview resume={student.resume} studentName={nameOf(student)} />
            {student.resume.previous_note && (
              <p className="text-sm text-slate-600"><span className="font-medium text-ink">Your earlier feedback:</span> {student.resume.previous_note}</p>
            )}
            {reviewing && (
              <TextArea id="resume-note" label="Feedback (needed when asking to resubmit)" value={note} error={error} rows={2}
                onChange={(e) => { setNote(e.target.value); setError('') }} placeholder="Tell the student what to change…" />
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
