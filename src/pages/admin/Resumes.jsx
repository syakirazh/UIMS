import { useState } from 'react'
import { CheckCircle2, Eye, FileCheck2, Inbox, RotateCcw } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, Avatar, StatusBadge, EmptyState } from '../../components/ui'
import FilterTabs from '../../components/FilterTabs'
import { Modal } from '../../components/Modal'
import { ResumePreview } from '../../components/ResumeViewer'
import BusyButton from '../../components/BusyButton'
import { TextArea } from '../../components/Form'
import SearchBox from '../../components/SearchBox'
import { useToast } from '../../components/Toast'
import { cn, formatDate, formatFileSize, matchesSearch } from '../../lib/helpers'
import { RESUME_STATUS } from '../../../shared/constants'

const TABS = [
  { key: RESUME_STATUS.SUBMITTED, label: 'To review' },
  { key: RESUME_STATUS.REJECTED, label: 'Needs changes' },
  { key: RESUME_STATUS.APPROVED, label: 'Approved' },
  { key: 'none', label: 'Not submitted' },
]

export default function Resumes() {
  const { counted: data, lookups, actions } = useApp()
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
    <div className="space-y-6">
      <PageHeader title="Resumes" subtitle="Students can apply to companies once their resume is approved and they have a supervisor." icon={FileCheck2} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs value={tab} onChange={setTab} tabs={TABS.map((t) => ({ ...t, count: inTab(t.key).length }))} />
        <SearchBox value={search} onChange={setSearch} label="Search resumes" placeholder="Name, matrix no., course…" className="sm:w-72" />
      </div>

      {list.length === 0 && search.trim() ? (
        <EmptyState icon={Inbox} title="No matches" message={`Nobody in this group matches “${search.trim()}”.`}
          action={<button onClick={() => setSearch('')} className="btn-secondary">Clear search</button>} />
      ) : list.length === 0 ? (
        <EmptyState icon={Inbox} title={tab === RESUME_STATUS.SUBMITTED ? 'No resumes to review' : 'Nothing here'}
          message={tab === RESUME_STATUS.SUBMITTED ? 'New submissions from students will appear here.' : 'No students are in this group right now.'} />
      ) : (
        <ul className="card divide-y divide-line">
          {list.map((s) => (
            <li key={s.student_id} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <Avatar name={nameOf(s)} size={40} />
              <div className="min-w-0 flex-1 basis-48">
                <p className="truncate font-medium text-ink">{nameOf(s)}</p>
                <p className="truncate text-xs text-muted">{s.matrix_no} · {s.course}</p>
                {s.resume && <p className="truncate text-xs text-muted">{s.resume.file_name} · {formatFileSize(s.resume.size)} · {formatDate(s.resume.date_submitted)}</p>}
                {s.resume?.approved_version && <p className="text-xs text-muted">Update to an approved resume, which still counts for now.</p>}
                {s.resume?.status === RESUME_STATUS.REJECTED && <p className="mt-1 text-sm text-slate-600">“{s.resume.note}”</p>}
              </div>
              {s.resume && (
                <>
                  <StatusBadge status={s.resume.status} kind="resume" />
                  <button onClick={() => open(s)} className={cn('btn-sm', tab === RESUME_STATUS.SUBMITTED ? 'btn-primary' : 'btn-secondary')}>
                    <Eye size={14} /> {tab === RESUME_STATUS.SUBMITTED ? 'Review' : 'View'}
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={!!student}
        onClose={close}
        title={reviewing ? 'Review resume' : 'Resume'}
        description={student ? `${nameOf(student)} · ${student.course}` : ''}
        size="xl"
        footer={reviewing ? (
          <>
            <BusyButton onClick={() => decide(false)} className="btn-danger"><RotateCcw size={16} /> Ask to resubmit</BusyButton>
            <BusyButton onClick={() => decide(true)} className="btn-cta"><CheckCircle2 size={16} /> Approve</BusyButton>
          </>
        ) : <button onClick={close} className="btn-secondary">Close</button>}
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
