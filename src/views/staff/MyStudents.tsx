import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import {
  Users, Hash, GraduationCap, ClipboardCheck, UserPlus, CheckCircle2, PenLine, CalendarDays,
  UserMinus, Inbox, Play, XCircle, BookOpen, FileText, MessageSquare,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, StatusBadge, EmptyState, RatingStars, Avatar, CompanyMark } from '@/components/ui/Primitives'
import FilterTabs from '@/components/ui/FilterTabs'
import { Modal } from '@/components/ui/Modal'
import ConfirmModal from '@/components/ui/ConfirmModal'
import BusyButton from '@/components/ui/BusyButton'
import InternshipFeedback from '@/components/students/InternshipFeedback'
import StudentModal from '@/components/students/StudentModal'
import { TextArea, TextInput } from '@/components/ui/Form'
import SearchBox from '@/components/ui/SearchBox'
import SessionFilter, { recordInSession } from '@/components/ui/SessionFilter'
import type { IntakeSession } from '@/lib/api'
import { useToast } from '@/components/ui/Toast'
import { openPlacementConfirmationLetter } from '@/lib/placementLetterGenerator'
import { formatDate, formatDateRange, matchesSearch } from '../../lib/helpers'
import { INTERNSHIP_STATUS } from '../../../shared/constants'

// The staff dashboard links here with ?show=<key>
const FILTERS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'ongoing', label: 'Ongoing', test: (s) => s.internship?.status === INTERNSHIP_STATUS.ONGOING },
  { key: 'evaluate', label: 'To evaluate', test: (s) => !!s.evaluationDue },
]

function StudentRow({ s, index, onStart, onEvaluate, onComplete, onCancel, onRemove, onProfile, onLetter, onLogbooks, pendingLogbooks = 0 }) {
  const intn = s.internship
  return (
    <tr
      onClick={() => onProfile(s)}
      className="cursor-pointer transition-colors hover:bg-slate-50/70"
    >
      <td className="w-10 pl-4 pr-1 py-2.5 text-center text-xs tabular-nums text-muted">{index + 1}</td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <Avatar name={s.user?.name} size={28} />
          <div className="min-w-0 leading-[1.15]">
            <p className="truncate font-medium text-ink">{s.user?.name}</p>
            <p className="truncate text-[10px] tabular-nums text-muted">{s.matrix_no}</p>
          </div>
        </div>
      </td>
      <td data-label="Course" className="px-3 py-2.5 text-xs text-slate-600">{s.course}</td>
      <td data-label="CGPA" className="whitespace-nowrap px-3 py-2.5 text-xs tabular-nums text-slate-600">{s.cgpa ?? '-'}</td>
      <td data-label="Placement" className="px-3 py-2.5">
        {intn ? (
          <div className="flex items-center gap-2">
            <StatusBadge status={intn.status} kind="internship" />
            <span className="hidden truncate text-xs text-muted xl:inline">{intn.company?.company_name}</span>
          </div>
        ) : s.pendingApps > 0 ? (
          <Link
            href="/app/applications"
            onClick={(e) => e.stopPropagation()}
            className="badge bg-amber-50 text-amber-800 transition-colors hover:bg-amber-100 cursor-pointer"
          >
            <ClipboardCheck size={11} /> {s.pendingApps} to review
          </Link>
        ) : (
          <span className="text-xs text-muted">Not placed</span>
        )}
      </td>
      <td className="py-2.5 pr-4 text-right" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-wrap items-center justify-end gap-1">
          {intn && intn.status === INTERNSHIP_STATUS.PENDING && (
            <button onClick={() => onStart(intn)} className="btn-cta btn-sm h-7 px-2 text-xs"><Play size={12} /> Start</button>
          )}
          {s.evaluationDue && (
            <button onClick={() => onEvaluate(s.evaluationDue)} className="btn-cta btn-sm h-7 px-2 text-xs"><PenLine size={12} /> Evaluate</button>
          )}
          {intn && intn.status === INTERNSHIP_STATUS.ONGOING && (
            <button onClick={() => onComplete(intn)} className="btn-secondary btn-sm h-7 px-2 text-xs"><CheckCircle2 size={12} /> Complete</button>
          )}
          {s.hasActiveInternship && (
            <button onClick={() => onCancel(intn)} className="btn-danger btn-sm h-7 px-2 text-xs" title="Cancel placement"><XCircle size={12} /></button>
          )}
          {intn && intn.status !== INTERNSHIP_STATUS.TERMINATED && (
            <button onClick={() => onLogbooks(s)} className="btn-secondary btn-sm h-7 px-2 text-xs" title="Logbooks">
              <BookOpen size={12} />{pendingLogbooks > 0 ? ` ${pendingLogbooks}` : ''}
            </button>
          )}
          {intn && intn.status !== INTERNSHIP_STATUS.TERMINATED && (
            <button onClick={() => onLetter(s, intn)} className="btn-secondary btn-sm h-7 px-2 text-xs" title="Placement letter">
              <FileText size={12} />
            </button>
          )}
          <Link
            href={`/app/messages?student=${encodeURIComponent(s.user_id)}`}
            className="btn-secondary btn-sm h-7 px-2 text-xs"
            title={`Message ${s.user?.name}`}
            aria-label={`Message ${s.user?.name}`}
          >
            <MessageSquare size={12} />
          </Link>
          <button onClick={() => onRemove(s)} className="btn-danger btn-sm h-7 px-2 text-xs" title="Remove from supervision" aria-label={`Remove ${s.user?.name}`}><UserMinus size={12} /></button>
        </div>
      </td>
    </tr>
  )
}

export default function MyStudents() {
  const { profile, queries, actions, today, currentUser, data } = useApp()
  const toast = useToast()
  const staffId = profile.staff_id

  const myStudents = queries.myStudents(staffId)
  const params = useSearchParams()
  const router = useRouter()
  const filter = FILTERS.find((f) => f.key === params.get('show')) || FILTERS[0]
  const [search, setSearch] = useState('')
  const [sessionId, setSessionId] = useState('')
  const [activeSession, setActiveSession] = useState<IntakeSession | null>(null)
  const studentInSession = (s) => {
    if (!activeSession) return true
    const hasIntn = s.internship ? recordInSession(s.internship, activeSession) : false
    const hasApp = data.applications.some((a) => a.student_id === s.student_id && recordInSession(a, activeSession))
    return hasIntn || hasApp
  }
  const found = myStudents
    .filter(studentInSession)
    .filter((s) => matchesSearch(search, s.user?.name, s.matrix_no, s.course, s.internship?.company?.company_name))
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
  const [logbookStudent, setLogbookStudent] = useState(null)
  const [logbookNotes, setLogbookNotes] = useState({})
  const [industryForm, setIndustryForm] = useState({
    supervisorName: '', supervisorEmail: '', technical: 0, workEthic: 0, communication: 0, note: '',
  })

  const logbookInternship = logbookStudent?.internship || null
  const logbookEntries = logbookInternship ? queries.logbooksForInternship(logbookInternship.internship_id) : []
  const industryEvaluation = logbookInternship ? queries.industryEvaluationFor(logbookInternship.internship_id) : null

  const openLogbooks = (s) => {
    const intn = s.internship
    const existing = intn ? queries.industryEvaluationFor(intn.internship_id) : null
    setLogbookNotes({})
    setIndustryForm({
      supervisorName: existing?.supervisor_name || '',
      supervisorEmail: existing?.supervisor_email || '',
      technical: existing?.technical_score || 0,
      workEthic: existing?.work_ethic_score || 0,
      communication: existing?.communication_score || 0,
      note: existing?.feedback_note || '',
    })
    setLogbookStudent(s)
  }
  const reviewLogbook = async (entry, decision) => {
    const res = await actions.reviewLogbook(entry.logbook_id, { decision, note: logbookNotes[entry.logbook_id] || '' })
    report(res, decision === 'approved' ? `Week ${entry.week_number} logbook approved.` : `Week ${entry.week_number} sent back for revision.`)
  }
  const submitIndustryEvaluation = async () => {
    if (!logbookInternship) return
    const res = await actions.saveIndustryEvaluation(logbookInternship.internship_id, {
      supervisor_name: industryForm.supervisorName,
      supervisor_email: industryForm.supervisorEmail,
      technical_score: industryForm.technical,
      work_ethic_score: industryForm.workEthic,
      communication_score: industryForm.communication,
      feedback_note: industryForm.note,
    })
    if (res.ok) toast('Industry evaluation saved.', 'success')
    else toast(res.error || 'Could not save industry evaluation.', 'error')
  }
  const sendLetter = (s, intn) => {
    const referenceNo = `UIMS/${new Date().getFullYear()}/${String(intn.internship_id).replace(/[^a-z0-9]/gi, '').toUpperCase()}`
    openPlacementConfirmationLetter({
      referenceNo,
      studentName: s.user?.name || '',
      matrixNo: s.matrix_no,
      course: s.course,
      companyName: intn.company?.company_name || '',
      companyAddress: intn.company?.address || '',
      supervisorName: currentUser?.name || '',
      startDate: intn.start_date,
      endDate: intn.end_date,
    })
  }
  const pendingLogbooksFor = (studentId) =>
    (data.internships || [])
      .filter((i: any) => i.student_id === studentId)
      .flatMap((i: any) => queries.logbooksForInternship(i.internship_id))
      .filter((l: any) => l.status === 'submitted').length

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
    <div className="flex h-[calc(100svh-7.5rem)] min-h-[460px] flex-col gap-3 lg:h-[calc(100svh-3.5rem)]">
      <div className="shrink-0">
        <PageHeader title="My students" subtitle="Students under your academic supervision." icon={Users}>
          <button onClick={openAdd} className="btn-primary btn-sm h-8 px-3 text-xs"><UserPlus size={13} /> Add student</button>
        </PageHeader>
      </div>

      {myStudents.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students yet"
          message="Take students under your supervision to review their applications and place them."
          action={<button onClick={openAdd} className="btn-primary btn-sm h-8 px-3 text-xs"><UserPlus size={13} /> Add a student</button>}
        />
      ) : (
        <>
          <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <FilterTabs value={filter.key} onChange={(key) => router.replace(key === 'all' ? '/app/students' : `/app/students?show=${key}`)}
              tabs={FILTERS.map((f) => ({ ...f, count: found.filter(f.test).length }))} />
            <div className="flex flex-wrap items-center gap-2">
              <SessionFilter value={sessionId} onChange={(id, s) => { setSessionId(id); setActiveSession(s) }} />
              <SearchBox value={search} onChange={setSearch} label="Search my students" placeholder="Name, matrix no., company..." className="sm:w-52" />
            </div>
          </div>
          {shown.length === 0 && search.trim() ? (
            <EmptyState icon={Users} title="No matches" message={`None of your students in this list match “${search.trim()}”.`}
              action={<button onClick={() => setSearch('')} className="btn-secondary btn-sm">Clear search</button>} />
          ) : shown.length === 0 ? (
            <EmptyState icon={Users} title={filter.key === 'evaluate' ? 'No evaluations due' : 'No ongoing internships'} message="Students will appear here when there is something to show." />
          ) : (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)]">
              <div className="table-wrap flex-1 overflow-y-auto">
                <table className="card-table w-full text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-muted">
                      <th className="w-10 pl-4 pr-1 py-2.5 text-center font-medium">#</th>
                      <th className="px-4 py-2.5 font-medium">Student</th>
                      <th className="px-3 py-2.5 font-medium">Course</th>
                      <th className="whitespace-nowrap px-3 py-2.5 font-medium">CGPA</th>
                      <th className="px-3 py-2.5 font-medium">Placement</th>
                      <th className="py-2.5 pr-4 text-right font-medium"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {shown.map((s, idx) => (
                      <StudentRow
                        key={s.student_id}
                        s={s}
                        index={idx}
                        onStart={start}
                        onEvaluate={openEval}
                        onComplete={complete}
                        onCancel={openCancel}
                        onRemove={remove}
                        onProfile={setProfileOf}
                        onLetter={sendLetter}
                        onLogbooks={openLogbooks}
                        pendingLogbooks={pendingLogbooksFor(s.student_id)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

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

      <Modal
        open={!!logbookStudent}
        onClose={() => setLogbookStudent(null)}
        title="Logbook & industry evaluation"
        description={logbookStudent ? `${logbookStudent.user?.name} · ${logbookInternship?.company?.company_name || ''}` : ''}
        footer={<button onClick={() => setLogbookStudent(null)} className="btn-secondary">Close</button>}
      >
        <div className="space-y-5">
          <div>
            <h4 className="font-semibold text-ink">Weekly logbooks</h4>
            {logbookEntries.length === 0 ? (
              <p className="mt-2 text-sm text-muted">No logbook entries from this student yet.</p>
            ) : (
              <ul className="mt-2 space-y-3">
                {logbookEntries.map((entry: any) => (
                  <li key={entry.logbook_id} className="rounded-xl border border-line bg-canvas/40 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-ink">Week {entry.week_number} <span className="ml-1 font-normal tabular-nums text-muted">{Number(entry.hours_logged)} hrs</span></p>
                      <span className={`badge ${
                        entry.status === 'approved' ? 'bg-emerald-50 text-emerald-700'
                          : entry.status === 'needs_revision' ? 'bg-red-50 text-red-600'
                            : 'bg-amber-50 text-amber-800'
                      }`}>
                        {entry.status === 'approved' ? 'Approved' : entry.status === 'needs_revision' ? 'Needs revision' : 'Pending review'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{entry.summary}</p>
                    {entry.supervisor_note && <p className="mt-2 rounded-lg bg-surface px-2.5 py-1.5 text-[11px] text-ink border border-line/70"><span className="font-semibold">Note:</span> {entry.supervisor_note}</p>}
                    {entry.status === 'submitted' && (
                      <div className="mt-2.5 space-y-2">
                        <TextInput
                          label={`Note for week ${entry.week_number}`}
                          name={`logbook-note-${entry.logbook_id}`}
                          value={logbookNotes[entry.logbook_id] || ''}
                          onChange={(e) => setLogbookNotes({ ...logbookNotes, [entry.logbook_id]: e.target.value })}
                          placeholder="Required when asking for a revision"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          <button type="button" onClick={() => reviewLogbook(entry, 'approved')} className="btn-cta btn-sm h-7 px-2.5 text-xs"><CheckCircle2 size={12} /> Approve</button>
                          <button type="button" onClick={() => reviewLogbook(entry, 'needs_revision')} className="btn-secondary btn-sm h-7 px-2.5 text-xs"><PenLine size={12} /> Needs revision</button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {logbookInternship && (
            <div className="border-t border-line pt-3">
              <h4 className="text-xs font-semibold text-ink">Industry supervisor evaluation</h4>
              <p className="mt-0.5 text-[11px] text-muted">Record what the company supervisor reported for this intern.</p>
              <div className="mt-2.5 space-y-2.5">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <TextInput label="Supervisor name" name="industry-supervisor" value={industryForm.supervisorName} onChange={(e) => setIndustryForm({ ...industryForm, supervisorName: e.target.value })} />
                  <TextInput label="Supervisor email" name="industry-email" type="email" value={industryForm.supervisorEmail} onChange={(e) => setIndustryForm({ ...industryForm, supervisorEmail: e.target.value })} />
                </div>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <div>
                    <p className="label">Technical</p>
                    <RatingStars label="Technical" value={industryForm.technical} size={18} onChange={(v) => setIndustryForm({ ...industryForm, technical: v })} />
                  </div>
                  <div>
                    <p className="label">Work ethic</p>
                    <RatingStars label="Work ethic" value={industryForm.workEthic} size={18} onChange={(v) => setIndustryForm({ ...industryForm, workEthic: v })} />
                  </div>
                  <div>
                    <p className="label">Communication</p>
                    <RatingStars label="Communication" value={industryForm.communication} size={18} onChange={(v) => setIndustryForm({ ...industryForm, communication: v })} />
                  </div>
                </div>
                <TextArea label="Feedback note" rows={2} value={industryForm.note} onChange={(e) => setIndustryForm({ ...industryForm, note: e.target.value })} placeholder="Summary from the industry supervisor..." />
                <button type="button" onClick={submitIndustryEvaluation} className="btn-cta btn-sm h-7 px-2.5 text-xs">
                  <CheckCircle2 size={12} /> {industryEvaluation ? 'Update evaluation' : 'Save evaluation'}
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        title="Cancel this placement?"
        description={cancelling ? `${cancelling.studentUser?.name} - ${cancelling.company?.company_name}` : ''}
        size="sm"
        footer={
          <>
            <button onClick={() => setCancelling(null)} className="btn-secondary btn-sm h-8 px-3 text-xs">Keep</button>
            <BusyButton onClick={submitCancel} className="btn-danger btn-sm h-8 px-3 text-xs"><XCircle size={13} /> Cancel placement</BusyButton>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs leading-relaxed text-slate-600">Use this if the placement was a mistake or the student is leaving. The intake slot becomes free and the student can apply again.</p>
          <TextArea label="Reason for the student" required error={error} value={reason} onChange={(e) => { setReason(e.target.value); setError('') }} rows={2} placeholder="Explain why the placement is cancelled..." />
        </div>
      </Modal>

      <Modal
        open={!!target}
        onClose={() => setTarget(null)}
        title={target?.comment ? 'Edit evaluation' : 'Record evaluation'}
        description={target ? `${target.studentUser?.name} - ${target.company?.company_name}` : ''}
        size="sm"
        footer={
          <>
            <button onClick={() => setTarget(null)} className="btn-secondary btn-sm h-8 px-3 text-xs">Cancel</button>
            <BusyButton onClick={submitEval} className="btn-cta btn-sm h-8 px-3 text-xs"><CheckCircle2 size={13} /> Save</BusyButton>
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
