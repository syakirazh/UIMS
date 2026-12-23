import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Users, Hash, GraduationCap, ClipboardCheck, UserPlus, CheckCircle2, PenLine, CalendarDays,
  UserMinus, UserRound, Inbox, Play, XCircle,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, StatusBadge, EmptyState, RatingStars, Avatar, CompanyMark } from '../../components/ui'
import FilterTabs from '../../components/FilterTabs'
import { Modal } from '../../components/Modal'
import ConfirmModal from '../../components/ConfirmModal'
import BusyButton from '../../components/BusyButton'
import InternshipFeedback from '../../components/InternshipFeedback'
import StudentModal from '../../components/StudentModal'
import { TextArea } from '../../components/Form'
import SearchBox from '../../components/SearchBox'
import { useToast } from '../../components/Toast'
import { formatDate, formatDateRange, matchesSearch } from '../../lib/helpers'
import { INTERNSHIP_STATUS } from '../../../shared/constants'

// The staff dashboard links here with ?show=<key>
const FILTERS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'ongoing', label: 'Ongoing', test: (s) => s.internship?.status === INTERNSHIP_STATUS.ONGOING },
  { key: 'evaluate', label: 'To evaluate', test: (s) => !!s.evaluationDue },
]

function StudentCard({ s, onStart, onEvaluate, onComplete, onCancel, onRemove, onProfile }) {
  const intn = s.internship
  const isMine = intn?.supervisor_id === s.supervisor_id // not when an earlier supervisor placed them
  return (
    <div className="card p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-4">
          <Avatar name={s.user?.name} size={48} />
          <div>
            <p className="font-semibold text-ink">{s.user?.name}</p>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
              <span className="inline-flex items-center gap-1"><Hash size={12} /> {s.matrix_no}</span>
              <span className="inline-flex items-center gap-1"><GraduationCap size={12} /> {s.course}</span>
              <span>CGPA {s.cgpa ?? '—'}</span>
            </p>
            {intn ? (
              <div className="mt-2 flex items-center gap-2.5">
                <CompanyMark name={intn.company?.company_name} size={32} />
                <div className="text-sm">
                  <p className="font-medium text-ink">{intn.company?.company_name}</p>
                  <p className="inline-flex items-center gap-1.5 text-xs text-muted"><CalendarDays size={11} /> {formatDateRange(intn.start_date, intn.end_date)}</p>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted">
                {s.pendingApps > 0
                  ? <>Has <span className="font-medium text-ink">{s.pendingApps}</span> application{s.pendingApps === 1 ? '' : 's'} to review</>
                  : 'No applications to review.'}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-col items-start gap-2 lg:items-end">
          {intn ? <StatusBadge status={intn.status} kind="internship" /> : <span className="badge bg-slate-100 text-slate-600">Not placed</span>}
            <div className="flex flex-wrap gap-2 lg:justify-end">
              {!s.hasActiveInternship && s.pendingApps > 0 && (
                <Link to="/app/applications" className="btn-secondary btn-sm"><ClipboardCheck size={14} /> Review</Link>
              )}
              {intn && intn.status === INTERNSHIP_STATUS.PENDING && (
                <button onClick={() => onStart(intn)} className="btn-cta btn-sm"><Play size={13} /> Start</button>
              )}
              {s.evaluationDue && (
                <button onClick={() => onEvaluate(s.evaluationDue)} className="btn-cta btn-sm"><PenLine size={13} /> Evaluate</button>
              )}
              {intn && intn.status === INTERNSHIP_STATUS.ONGOING && (
                <button onClick={() => onComplete(intn)} className="btn-secondary btn-sm"><CheckCircle2 size={14} /> Complete</button>
              )}
              {s.hasActiveInternship && (
              <button onClick={() => onCancel(intn)} className="btn-danger btn-sm"><XCircle size={14} /> Cancel placement</button>
            )}
            <button onClick={() => onProfile(s)} className="btn-secondary btn-sm"><UserRound size={14} /> Profile</button>
              <button onClick={() => onRemove(s)} className="btn-ghost btn-sm" title="Remove from supervision"><UserMinus size={14} /> Remove</button>
            </div>
        </div>
      </div>

      {intn && (intn.review || intn.comment) && (
        <div className="mt-4 border-t border-line pt-4">
          <InternshipFeedback
            intn={intn}
            evaluationTitle={isMine ? 'Your evaluation' : `Evaluation by ${intn.supervisorUser?.name || 'an earlier supervisor'}`}
            onEditEvaluation={isMine ? () => onEvaluate(intn) : undefined}
          />
        </div>
      )}
    </div>
  )
}

export default function MyStudents() {
  const { profile, queries, actions, today } = useApp()
  const toast = useToast()
  const staffId = profile.staff_id

  const myStudents = queries.myStudents(staffId)
  const [params, setParams] = useSearchParams()
  const filter = FILTERS.find((f) => f.key === params.get('show')) || FILTERS[0]
  const [search, setSearch] = useState('')
  const found = myStudents.filter((s) => matchesSearch(search, s.user?.name, s.matrix_no, s.course, s.internship?.company?.company_name))
  const shown = found.filter(filter.test)

  const [addOpen, setAddOpen] = useState(false)
  const [addSearch, setAddSearch] = useState('')
  const available = queries.unsupervisedStudents()
  const addable = available.filter((s) => matchesSearch(addSearch, s.user?.name, s.matrix_no, s.course))
  const openAdd = () => { setAddSearch(''); setAddOpen(true) }
  const [target, setTarget] = useState(null) // internship being evaluated
  const [form, setForm] = useState({ perf: 0, prof: 0, note: '' })
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(null) // internship being cancelled
  const [reason, setReason] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [profileOf, setProfileOf] = useState(null) // student whose details are open

  const report = (res, message) => toast(res.ok ? message : res.error, res.ok ? 'success' : 'error')
  const take = async (s) => report(await actions.assignSupervisor(s.student_id, staffId, null), `${s.user?.name.split(' ')[0]} is now under your supervision.`)
  const remove = (s) => {
    const reason = queries.supervisorLockReason(s.student_id)
    if (reason) return toast(reason, 'error')
    setConfirm({
      title: `Remove ${s.user?.name}?`,
      message: 'You will no longer supervise this student or review their applications. They will be without a supervisor until someone takes them on.',
      label: 'Remove student',
      danger: true,
      run: async () => {
        const res = await actions.assignSupervisor(s.student_id, null, staffId)
        toast(res.ok ? 'Student removed from your supervision.' : res.error, res.ok ? 'info' : 'error')
      },
    })
  }
  const start = (intn) => setConfirm({
    title: 'Start this internship?',
    message: intn.start_date > today
      ? `${intn.studentUser?.name} at ${intn.company?.company_name} was planned to start on ${formatDate(intn.start_date)}. Starting now records today, ${formatDate(today)}, as the start date. This can't be undone.`
      : `${intn.studentUser?.name} at ${intn.company?.company_name}, planned to start on ${formatDate(intn.start_date)}. This can't be undone.`,
    label: 'Start internship',
    run: async () => report(await actions.startInternship(intn.internship_id), 'Internship marked as ongoing.'),
  })
  const complete = (intn) => setConfirm({
    title: 'Complete this internship?',
    message: intn.end_date > today && today > intn.start_date
      ? `${intn.studentUser?.name} at ${intn.company?.company_name} was planned to end on ${formatDate(intn.end_date)}. Completing now records today, ${formatDate(today)}, as the end date. This can't be undone.`
      : `${intn.studentUser?.name} at ${intn.company?.company_name}, planned to end on ${formatDate(intn.end_date)}. This can't be undone.`,
    label: 'Complete internship',
    run: async () => report(await actions.completeInternship(intn.internship_id), 'Internship marked as completed.'),
  })

  const openCancel = (intn) => { setCancelling(intn); setReason(''); setError('') }
  const submitCancel = async () => {
    const res = await actions.cancelPlacement(cancelling.internship_id, reason)
    if (!res.ok) return setError(res.error)
    toast('Placement cancelled.', 'info')
    setCancelling(null)
  }

  // Starts from the saved evaluation when there is one to correct
  const openEval = (intn) => {
    const c = intn.comment
    setTarget(intn)
    setForm({ perf: c?.company_performance_rating || 0, prof: c?.professional_score || 0, note: c?.suitability_note || '' })
    setError('')
  }
  const submitEval = async () => {
    if (!form.perf || !form.prof) return setError('Please provide both ratings.')
    if (form.note.trim().length < 10) return setError('Please add a short suitability note.')
    const res = await actions.saveEvaluation(target.internship_id, {
      company_performance_rating: form.perf, professional_score: form.prof, suitability_note: form.note.trim(),
    })
    if (!res.ok) return setError(res.error)
    toast(target.comment ? 'Evaluation updated.' : 'Evaluation recorded.', 'success')
    setTarget(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader title="My students" subtitle="Students under your academic supervision — place them and record evaluations." icon={Users}>
        <button onClick={openAdd} className="btn-primary"><UserPlus size={18} /> Add student</button>
      </PageHeader>

      {myStudents.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students yet"
          message="Take students under your supervision to review their applications and place them."
          action={<button onClick={openAdd} className="btn-primary"><UserPlus size={16} /> Add a student</button>}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <FilterTabs value={filter.key} onChange={(key) => setParams(key === 'all' ? {} : { show: key }, { replace: true })}
              tabs={FILTERS.map((f) => ({ ...f, count: found.filter(f.test).length }))} />
            <SearchBox value={search} onChange={setSearch} label="Search my students" placeholder="Name, matrix no., company…" className="sm:w-72" />
          </div>
          {shown.length === 0 && search.trim() ? (
            <EmptyState icon={Users} title="No matches" message={`None of your students in this list match “${search.trim()}”.`}
              action={<button onClick={() => setSearch('')} className="btn-secondary">Clear search</button>} />
          ) : shown.length === 0 ? (
            <EmptyState icon={Users} title={filter.key === 'evaluate' ? 'No evaluations due' : 'No ongoing internships'} message="Students will appear here when there is something to show." />
          ) : shown.map((s) => (
            <StudentCard key={s.student_id} s={s} onStart={start} onEvaluate={openEval} onComplete={complete} onCancel={openCancel} onRemove={remove} onProfile={setProfileOf} />
          ))}
        </div>
      )}

      {/* Add student modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add a student to supervise" description="Students not yet assigned to a supervisor.">
        {available.length === 0 ? (
          <div className="py-6 text-center text-sm text-muted">
            <Inbox size={28} className="mx-auto mb-2 text-slate-300" />
            Every student already has a supervisor.
          </div>
        ) : (
          <>
            <SearchBox value={addSearch} onChange={setAddSearch} label="Search students to add" placeholder="Name, matrix no., course…" />
            {addable.length === 0 && <p className="py-6 text-center text-sm text-muted">No students match “{addSearch.trim()}”.</p>}
            <ul className="mt-2 divide-y divide-line">
              {addable.map((s) => (
                <li key={s.student_id} className="flex items-center gap-3 py-3">
                  <Avatar name={s.user?.name} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{s.user?.name}</p>
                    <p className="truncate text-xs text-muted">{s.matrix_no} · {s.course} · {s.pendingApps} application{s.pendingApps === 1 ? '' : 's'}</p>
                  </div>
                  <BusyButton onClick={() => take(s)} className="btn-cta btn-sm"><UserPlus size={14} /> Supervise</BusyButton>
                </li>
              ))}
            </ul>
          </>
        )}
      </Modal>

      <StudentModal student={profileOf} onClose={() => setProfileOf(null)} />
      <ConfirmModal confirm={confirm} onClose={() => setConfirm(null)} />

      {/* Cancel placement modal */}
      <Modal
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        title="Cancel this placement?"
        description={cancelling ? `${cancelling.studentUser?.name} · ${cancelling.company?.company_name}` : ''}
        footer={
          <>
            <button onClick={() => setCancelling(null)} className="btn-secondary">Keep placement</button>
            <BusyButton onClick={submitCancel} className="btn-danger"><XCircle size={16} /> Cancel placement</BusyButton>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">Use this if the placement was a mistake or the student is leaving. The intake slot becomes free and the student can apply to companies again. This can't be undone.</p>
          <TextArea label="Reason for the student" required error={error} value={reason} onChange={(e) => { setReason(e.target.value); setError('') }} rows={3} placeholder="Explain why the placement is cancelled…" />
        </div>
      </Modal>

      {/* Evaluate modal */}
      <Modal
        open={!!target}
        onClose={() => setTarget(null)}
        title={target?.comment ? 'Edit evaluation' : 'Record evaluation'}
        description={target ? `${target.studentUser?.name} · ${target.company?.company_name}` : ''}
        footer={
          <>
            <button onClick={() => setTarget(null)} className="btn-secondary">Cancel</button>
            <BusyButton onClick={submitEval} className="btn-cta"><CheckCircle2 size={16} /> Save evaluation</BusyButton>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="label">Company performance</p>
              <RatingStars label="Company performance" value={form.perf} size={28} onChange={(v) => { setForm({ ...form, perf: v }); setError('') }} />
            </div>
            <div>
              <p className="label">Professional score</p>
              <RatingStars label="Professional score" value={form.prof} size={28} onChange={(v) => { setForm({ ...form, prof: v }); setError('') }} />
            </div>
          </div>
          <TextArea
            label="Suitability note"
            value={form.note}
            onChange={(e) => { setForm({ ...form, note: e.target.value }); setError('') }}
            error={error}
            rows={4}
            hint="The student and administrators can read this. You can correct it later."
            placeholder="Assess the student's suitability, growth, and professionalism…"
          />
        </div>
      </Modal>
    </div>
  )
}
