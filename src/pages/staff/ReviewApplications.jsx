import { useMemo, useState } from 'react'
import {
  ClipboardCheck, GraduationCap, Hash, BookOpen, CheckCircle2, XCircle, Eye, Inbox, UserRound,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, StatusBadge, EmptyState, Avatar, CompanyMark } from '../../components/ui'
import FilterTabs from '../../components/FilterTabs'
import { Modal } from '../../components/Modal'
import StudentModal from '../../components/StudentModal'
import BusyButton from '../../components/BusyButton'
import { TextInput, TextArea } from '../../components/Form'
import { useToast } from '../../components/Toast'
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
  const [target, setTarget] = useState(null) // { app, type }
  const [form, setForm] = useState({ startDate: '', endDate: '', note: '' })
  const [error, setError] = useState('')
  const [profileOf, setProfileOf] = useState(null) // student whose details are open
  const slotsLeft = target ? queries.slotsLeft(target.app.company_id) : 0

  const pending = queries.pendingApplicationsForSupervisor(staffId)
  const decided = useMemo(
    () => queries.allApplications().filter((a) =>
      a.student?.supervisor_id === staffId &&
      (a.status === APPLICATION_STATUS.APPROVED || a.status === APPLICATION_STATUS.REJECTED)),
    [queries, staffId],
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
    <div className="space-y-6">
      <PageHeader title="Applications" subtitle="Review applications from students you supervise and assign them to a company." icon={ClipboardCheck} />

      <FilterTabs value={tab} onChange={setTab} tabs={[
        { key: 'pending', label: 'Pending', count: pending.length },
        { key: 'decided', label: 'Decided', count: decided.length },
      ]} />

      {list.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={tab === 'pending' ? 'No applications to review' : 'No decisions yet'}
          message={tab === 'pending'
            ? 'Applications from your supervised students will appear here. Add students from the My Students page.'
            : 'Assigned and rejected applications will be listed here.'}
        />
      ) : (
        <div className="space-y-4">
          {list.map((a) => (
            <div key={a.application_id} className="card p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <Avatar name={a.studentUser?.name} size={48} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-ink">{a.studentUser?.name}</p>
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
                        <span className="inline-flex items-center gap-1"><Hash size={12} /> {a.student?.matrix_no}</span>
                        <span className="inline-flex items-center gap-1"><GraduationCap size={12} /> {a.student?.course}</span>
                        <span>CGPA {a.student?.cgpa ?? '—'}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button onClick={() => setProfileOf({ ...a.student, user: a.studentUser })} className="btn-secondary btn-sm"><UserRound size={14} /> Profile</button>
                      <StatusBadge status={a.status} />
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2.5 rounded-lg bg-slate-50 p-3">
                    <CompanyMark name={a.company?.company_name} size={36} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{a.company?.company_name}</p>
                      <p className="truncate text-xs text-muted">{a.company?.field_of_work} · Applied {formatDate(a.date_applied)}</p>
                    </div>
                  </div>

                  {a.motivation && (
                    <p className="mt-2 flex items-start gap-2 text-sm text-slate-600">
                      <BookOpen size={15} className="mt-0.5 shrink-0 text-slate-400" /> {a.motivation}
                    </p>
                  )}
                  {a.review_note && (a.status === APPLICATION_STATUS.APPROVED || a.status === APPLICATION_STATUS.REJECTED) && (
                    <p className="mt-2 text-sm"><span className="font-medium text-ink">Decision note:</span> <span className="text-slate-600">{a.review_note}</span></p>
                  )}

                  {(a.status === APPLICATION_STATUS.APPLIED || a.status === APPLICATION_STATUS.UNDER_REVIEW) && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button onClick={() => openAssign(a)} className="btn-cta btn-sm"><CheckCircle2 size={15} /> Assign to company</button>
                      <button onClick={() => openReject(a)} className="btn-danger btn-sm"><XCircle size={15} /> Reject</button>
                      {a.status === APPLICATION_STATUS.APPLIED && (
                        <BusyButton onClick={() => review(a)} className="btn-secondary btn-sm"><Eye size={15} /> Mark under review</BusyButton>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <StudentModal student={profileOf} onClose={() => setProfileOf(null)} />

      {/* Assign modal */}
      <Modal
        open={target?.type === 'assign'}
        onClose={() => setTarget(null)}
        title="Assign student to company"
        description={target ? `${target.app.studentUser?.name} → ${target.app.company?.company_name}` : ''}
        footer={
          <>
            <button onClick={() => setTarget(null)} className="btn-secondary">Cancel</button>
            <BusyButton onClick={confirmAssign} className="btn-cta"><CheckCircle2 size={16} /> Confirm placement</BusyButton>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 rounded-lg bg-slate-50 p-3">
            <CompanyMark name={target?.app.company?.company_name} size={36} />
            <div>
              <p className="text-sm font-medium text-ink">{target?.app.company?.company_name}</p>
              <p className="text-xs text-muted">{slotsLeft} intake slot{slotsLeft === 1 ? '' : 's'} left</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Start date" type="date" min={today} value={form.startDate} onChange={(e) => { setForm({ ...form, startDate: e.target.value, endDate: addMonths(e.target.value, 6) }); setError('') }} required />
            <TextInput label="End date" type="date" min={form.startDate || today} value={form.endDate} onChange={(e) => { setForm({ ...form, endDate: e.target.value }); setError('') }} required />
          </div>
          {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}
          <TextArea label="Note (optional)" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} rows={2} placeholder="Any note for the student…" />
          <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            This creates an official internship with you as the academic supervisor, and closes the student's other open applications.
          </div>
        </div>
      </Modal>

      {/* Reject modal */}
      <Modal
        open={target?.type === 'reject'}
        onClose={() => setTarget(null)}
        title="Reject application"
        description={target ? `${target.app.studentUser?.name} · ${target.app.company?.company_name}` : ''}
        footer={
          <>
            <button onClick={() => setTarget(null)} className="btn-secondary">Cancel</button>
            <BusyButton onClick={confirmReject} className="btn-danger"><XCircle size={16} /> Reject application</BusyButton>
          </>
        }
      >
        <TextArea id="reject-note" label="Reason / feedback for the student" required error={error} value={form.note} onChange={(e) => { setForm({ ...form, note: e.target.value }); setError('') }} rows={4} placeholder="Help the student understand the decision…" />
      </Modal>
    </div>
  )
}
