import { useMemo, useState } from 'react'
import {
  ClipboardCheck, GraduationCap, Hash, BookOpen, CheckCircle2, XCircle, Eye, Inbox, UserRound,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, StatusBadge, EmptyState, Avatar, CompanyMark } from '@/components/ui/Primitives'
import FilterTabs from '@/components/ui/FilterTabs'
import SessionFilter, { recordInSession } from '@/components/ui/SessionFilter'
import type { IntakeSession } from '@/lib/api'
import { Modal } from '@/components/ui/Modal'
import StudentModal from '@/components/students/StudentModal'
import BusyButton from '@/components/ui/BusyButton'
import { TextInput, TextArea } from '@/components/ui/Form'
import { useToast } from '@/components/ui/Toast'
import { formatDate } from '../../lib/helpers'
import { APPLICATION_STATUS } from '../../../shared/constants'

function addMonths(dateStr, months) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  const day = d.getUTCDate()
  d.setUTCMonth(d.getUTCMonth() + months)
  if (d.getUTCDate() !== day) d.setUTCDate(0) // e.g. 31 Aug + 6 months: the last day of February
  return d.toISOString().slice(0, 10)
}

// Placements usually start on the first of next month
const nextMonth = (today) => addMonths(`${today.slice(0, 8)}01`, 1)

export default function ReviewApplications() {
  const { profile, queries, actions, today } = useApp()
  const toast = useToast()
  const staffId = profile.staff_id
  const [tab, setTab] = useState('pending')
  const [sessionId, setSessionId] = useState('')
  const [activeSession, setActiveSession] = useState<IntakeSession | null>(null)
  const [target, setTarget] = useState(null) // { app, type }
  const [form, setForm] = useState({ startDate: '', endDate: '', note: '' })
  const [error, setError] = useState('')
  const [profileOf, setProfileOf] = useState(null) // student whose details are open
  const slotsLeft = target ? queries.slotsLeft(target.app.company_id) : 0

  const pending = queries.pendingApplicationsForSupervisor(staffId).filter((a) => recordInSession(a, activeSession))
  const decided = useMemo(
    () => queries.allApplications().filter((a) =>
      a.student?.supervisor_id === staffId &&
      recordInSession(a, activeSession) &&
      (a.status === APPLICATION_STATUS.APPROVED || a.status === APPLICATION_STATUS.REJECTED)),
    [queries, staffId, activeSession],
  )

  const openAssign = (app) => {
    const startDate = nextMonth(today)
    setForm({ startDate, endDate: addMonths(startDate, 6), note: '' })
    setError('')
    setTarget({ app, type: 'assign' })
  }
  const openReject = (app) => { setForm({ startDate: '', endDate: '', note: '' }); setError(''); setTarget({ app, type: 'reject' }) }

  const confirmAssign = async () => {
    const res = await actions.assignToCompany(target.app.application_id, {
      staffId, startDate: form.startDate, endDate: form.endDate, note: form.note,
    })
    if (!res.ok) return setError(res.error)
    toast(`${target.app.studentUser?.name.split(' ')[0]} assigned to ${target.app.company?.company_name}.`, 'success')
    setTarget(null)
  }
  const confirmReject = async () => {
    const res = await actions.rejectApplication(target.app.application_id, staffId, form.note)
    if (!res.ok) return setError(res.error)
    toast('Application rejected.', 'info')
    setTarget(null)
  }
  const review = async (app) => {
    const res = await actions.markUnderReview(app.application_id, staffId)
    toast(res.ok ? 'Marked as under review.' : res.error, res.ok ? 'info' : 'error')
  }

  const list = tab === 'pending' ? pending : decided

  return (
    <div className="space-y-3.5">
      <PageHeader title="Applications" subtitle="Review student applications and assign placements." icon={ClipboardCheck} />

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <FilterTabs value={tab} onChange={setTab} tabs={[
          { key: 'pending', label: 'Pending', count: pending.length },
          { key: 'decided', label: 'Decided', count: decided.length },
        ]} />
        <SessionFilter value={sessionId} onChange={(id, s) => { setSessionId(id); setActiveSession(s) }} />
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={tab === 'pending' ? 'No applications to review' : 'No decisions yet'}
          message={tab === 'pending'
            ? 'Applications from your supervised students will appear here.'
            : 'Assigned and rejected applications will be listed here.'}
        />
      ) : (
        <div className="space-y-3">
          {list.map((a) => (
            <div key={a.application_id} className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={a.studentUser?.name} size={34} />
                  <div className="min-w-0 leading-[1.25]">
                    <p className="flex items-baseline gap-1.5 truncate">
                      <span className="truncate text-sm font-semibold text-ink">{a.studentUser?.name}</span>
                      <span className="shrink-0 text-[11px] font-normal tabular-nums text-muted">({a.student?.matrix_no})</span>
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted">
                      <span>{a.student?.course}</span>
                      <span
                        className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium leading-none tabular-nums ${
                          a.student?.cgpa == null
                            ? 'border-line bg-canvas text-muted'
                            : Number(a.student.cgpa) >= 3.5
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : Number(a.student.cgpa) >= 2.5
                                ? 'border-amber-200 bg-amber-50 text-amber-800'
                                : 'border-red-200 bg-red-50 text-red-600'
                        }`}
                      >
                        CGPA {a.student?.cgpa != null ? Number(a.student.cgpa).toFixed(2) : '-'}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button onClick={() => setProfileOf({ ...a.student, user: a.studentUser })} className="btn-secondary btn-sm h-7 px-2.5 text-xs">
                    <UserRound size={12} /> Profile
                  </button>
                  <StatusBadge status={a.status} />
                </div>
              </div>

              {a.motivation && (
                <p className="mt-3 border-l-2 border-line pl-3 text-xs leading-relaxed text-slate-600">
                  {a.motivation}
                </p>
              )}
              {a.review_note && (a.status === APPLICATION_STATUS.APPROVED || a.status === APPLICATION_STATUS.REJECTED) && (
                <p className="mt-2.5 text-xs">
                  <span className="font-medium text-ink">Decision note:</span> <span className="text-slate-600">{a.review_note}</span>
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-line/60 pt-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <CompanyMark name={a.company?.company_name} size={22} rounded="rounded" />
                  <span className="truncate text-xs font-medium text-ink">{a.company?.company_name}</span>
                  <span className="hidden text-[11px] tabular-nums text-muted sm:inline">Applied {formatDate(a.date_applied)}</span>
                </div>
                {(a.status === APPLICATION_STATUS.APPLIED || a.status === APPLICATION_STATUS.UNDER_REVIEW) && (
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {a.status === APPLICATION_STATUS.APPLIED && (
                      <BusyButton onClick={() => review(a)} className="btn-secondary btn-sm h-7 px-2.5 text-xs"><Eye size={12} /> Review</BusyButton>
                    )}
                    <button onClick={() => openReject(a)} className="btn-danger btn-sm h-7 px-2.5 text-xs"><XCircle size={12} /> Reject</button>
                    <button onClick={() => openAssign(a)} className="btn-cta btn-sm h-7 px-2.5 text-xs"><CheckCircle2 size={12} /> Assign</button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <StudentModal student={profileOf} onClose={() => setProfileOf(null)} />

      <Modal
        open={target?.type === 'assign'}
        onClose={() => setTarget(null)}
        title="Assign placement"
        description={target ? `${target.app.studentUser?.name} - ${target.app.company?.company_name}` : ''}
        size="md"
        footer={
          <>
            <button onClick={() => setTarget(null)} className="btn-secondary btn-sm h-8 px-3 text-xs">Cancel</button>
            <BusyButton onClick={confirmAssign} className="btn-cta btn-sm h-8 px-3 text-xs"><CheckCircle2 size={13} /> Confirm</BusyButton>
          </>
        }
      >
        <div className="space-y-3">
          <div className="flex items-center gap-2.5 rounded-lg border border-line bg-canvas/50 px-3 py-2">
            <CompanyMark name={target?.app.company?.company_name} size={28} rounded="rounded-md" />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-semibold text-ink">{target?.app.company?.company_name}</p>
              <p className="text-[11px] tabular-nums text-muted">{slotsLeft} slot{slotsLeft === 1 ? '' : 's'} left</p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextInput label="Start date" type="date" min={today} value={form.startDate} onChange={(e) => { setForm({ ...form, startDate: e.target.value, endDate: addMonths(e.target.value, 6) }); setError('') }} required />
            <TextInput label="End date" type="date" min={form.startDate || today} value={form.endDate} onChange={(e) => { setForm({ ...form, endDate: e.target.value }); setError('') }} required />
          </div>
          {error && <p role="alert" className="text-xs font-medium text-red-600">{error}</p>}
          <TextArea label="Note (optional)" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} rows={2} placeholder="Any note for the student..." />
          <p className="text-[11px] leading-relaxed text-muted">
            Creates an official internship under your supervision and closes other open applications.
          </p>
        </div>
      </Modal>

      <Modal
        open={target?.type === 'reject'}
        onClose={() => setTarget(null)}
        title="Reject application"
        description={target ? `${target.app.studentUser?.name} - ${target.app.company?.company_name}` : ''}
        size="sm"
        footer={
          <>
            <button onClick={() => setTarget(null)} className="btn-secondary btn-sm h-8 px-3 text-xs">Cancel</button>
            <BusyButton onClick={confirmReject} className="btn-danger btn-sm h-8 px-3 text-xs"><XCircle size={13} /> Reject</BusyButton>
          </>
        }
      >
        <TextArea id="reject-note" label="Feedback for the student" required error={error} value={form.note} onChange={(e) => { setForm({ ...form, note: e.target.value }); setError('') }} rows={3} placeholder="Explain the decision briefly..." />
      </Modal>
    </div>
  )
}
