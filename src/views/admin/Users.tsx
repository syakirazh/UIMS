import { useRef, useState } from 'react'
import Link from 'next/link'
import { Users as UsersIcon, UserPlus, UserCheck, Mail, Briefcase, Pencil, Save, Trash2, Upload, ChevronLeft, ChevronRight, MessageSquare } from 'lucide-react'
import { parseStudentImportCsv } from '@/lib/adminReports'
import { useApp } from '../../context/AppContext'
import { PageHeader, Avatar, StatusBadge, EmptyState } from '@/components/ui/Primitives'
import FilterTabs from '@/components/ui/FilterTabs'
import { Modal } from '@/components/ui/Modal'
import ConfirmModal from '@/components/ui/ConfirmModal'
import BusyButton from '@/components/ui/BusyButton'
import { TextInput, SelectInput } from '@/components/ui/Form'
import SearchBox from '@/components/ui/SearchBox'
import SessionFilter, { recordInSession } from '@/components/ui/SessionFilter'
import type { IntakeSession } from '@/lib/api'
import { useToast } from '@/components/ui/Toast'
import { isMatrixNo, isStaffNo, isValidCgpa, MATRIX_NO_HINT, passwordProblem, STAFF_NO_HINT, matchesSearch, primaryInternship, temporaryPassword } from '../../lib/helpers'
import { COURSES, DEPARTMENTS } from '../../../shared/constants'

const EMPTY = {
  name: '', username: '', email: '', password: '',
  staff_no: '', department: DEPARTMENTS[0], title: 'Lecturer', // staff only
  matrix_no: '', course: COURSES[0], cgpa: '', supervisor_id: '', // student only
}

export default function Users() {
  const { data, lookups, queries, actions } = useApp()
  const toast = useToast()
  const [tab, setTab] = useState('students') // 'students' | 'unassigned' | 'staff'
  const [search, setSearch] = useState('')
  const [sessionId, setSessionId] = useState('')
  const [activeSession, setActiveSession] = useState<IntakeSession | null>(null)
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 6
  const [account, setAccount] = useState(null) // open form: { type: 'student' | 'staff', userId (when editing) }
  const [confirm, setConfirm] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [assigning, setAssigning] = useState(null) // { student, staffId, error }
  const [importReport, setImportReport] = useState(null) // { created, errors }
  const fileInputRef = useRef<HTMLInputElement>(null)

  const importCsv = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const { validRows, errors: parseErrors } = parseStudentImportCsv(await file.text())
    let created = 0
    const problems = [...parseErrors]
    for (const row of validRows) {
      const res = await actions.createStudentAccount({
        name: row.name, email: row.email, matrix_no: row.matrixNo, course: row.course,
        cgpa: row.cgpa ?? '', password: temporaryPassword(), supervisor_id: '',
      })
      if (res.ok) created += 1
      else problems.push(`${row.matrixNo} (${row.name}): ${res.error}`)
    }
    setImportReport({ created, errors: problems })
    toast(`${created} student${created === 1 ? '' : 's'} imported.`, created ? 'success' : 'error')
  }

  const placementOf = (studentId) => primaryInternship(data.internships.filter((i) => i.student_id === studentId))?.status
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const studentInSession = (s) => {
    if (!activeSession) return true
    const hasInternship = data.internships.some((i) => i.student_id === s.student_id && recordInSession(i, activeSession))
    const hasApp = data.applications.some((a) => a.student_id === s.student_id && recordInSession(a, activeSession))
    return hasInternship || hasApp
  }
  const unassigned = data.students.filter((s) => !s.supervisor_id && studentInSession(s))
  const findStudent = (s) => {
    if (!studentInSession(s)) return false
    const user = lookups.userById(s.user_id)
    return matchesSearch(search, user?.name, user?.username, user?.email, s.matrix_no, s.course, lookups.userOfStaff(s.supervisor_id)?.name)
  }
  const findStaff = (s) => {
    const user = lookups.userById(s.user_id)
    return matchesSearch(search, user?.name, user?.username, user?.email, s.staff_no, s.department, s.title)
  }
  const found = { students: data.students.filter(findStudent), unassigned: unassigned.filter(findStudent), staff: data.staff.filter(findStaff) }
  const activeList = found[tab] || []
  const totalPages = Math.max(1, Math.ceil(activeList.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pagedList = activeList.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const startRow = activeList.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1
  const endRow = Math.min(safePage * PAGE_SIZE, activeList.length)
  const studentCountOf = (staffId) => data.students.filter((s) => s.supervisor_id === staffId).length
  const supervisorOptions = data.staff.map((s) => {
    const n = studentCountOf(s.staff_id)
    return { value: s.staff_id, label: `${lookups.userOfStaff(s.staff_id)?.name} · ${n} student${n === 1 ? '' : 's'} · ${s.department}` }
  })

  const lockReason = assigning?.student.supervisor_id ? queries.supervisorLockReason(assigning.student.student_id) : null
  const openAssign = (student) => setAssigning({ student, staffId: student.supervisor_id || '', error: '' })
  const saveSupervisor = async () => {
    const { student, staffId } = assigning
    const res = await actions.assignSupervisor(student.student_id, staffId || null, student.supervisor_id)
    if (!res.ok) { setAssigning({ ...assigning, error: res.error }); return }
    const name = lookups.userById(student.user_id)?.name
    toast(staffId ? `${lookups.userOfStaff(staffId)?.name} now supervises ${name}.` : `${name} no longer has a supervisor.`, 'success')
    setAssigning(null)
  }

  const isStudent = account?.type === 'student'
  const editingId = account?.userId

  const openCreate = (type) => { setForm({ ...EMPTY, password: temporaryPassword() }); setErrors({}); setAccount({ type }) }
  // `record` is the student or staff record
  const openEdit = (type, record) => {
    const { name, username, email } = lookups.userById(record.user_id)
    setForm({ ...EMPTY, ...record, cgpa: String(record.cgpa ?? ''), staff_no: record.staff_no ?? '', name, username, email, password: '' })
    setErrors({})
    setAccount({ type, userId: record.user_id })
  }
  const close = () => setAccount(null)

  const askRemove = () => {
    const userId = editingId
    const { name } = lookups.userById(userId)
    const reason = queries.accountLockReason(userId)
    if (reason) return toast(reason, 'error')
    close()
    setConfirm({
      title: `Remove ${name}?`,
      message: `${isStudent ? 'Their account, applications and resume' : 'Their account'} will be deleted. This can't be undone.`,
      label: 'Remove account',
      danger: true,
      run: async () => {
        const res = await actions.removeAccount(userId)
        toast(res.ok ? `${name}'s account was removed.` : res.error, res.ok ? 'info' : 'error')
      },
    })
  }

  const submit = async () => {
    const er: Record<string, string> = {}
    if (!form.name.trim()) er.name = 'Required'
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) er.email = 'Valid email required'
    const problem = editingId && !form.password ? '' : passwordProblem(form.password, isStudent ? form.matrix_no : form.staff_no, isStudent ? form.matrix_no : form.staff_no)
    if (problem) er.password = problem
    if (isStudent && !isMatrixNo(form.matrix_no)) er.matrix_no = form.matrix_no.trim() ? MATRIX_NO_HINT : 'Required'
    if (isStudent && !isValidCgpa(form.cgpa)) er.cgpa = 'Enter a number from 0 to 4'
    if (!isStudent && !isStaffNo(form.staff_no)) er.staff_no = form.staff_no.trim() ? STAFF_NO_HINT : 'Required'
    setErrors(er)
    if (Object.keys(er).length) return
    const res = await (editingId ? actions.updateAccount(editingId, form)
      : isStudent ? actions.createStudentAccount(form) : actions.createStaffAccount(form))
    if (!res.ok) { if (res.field) setErrors({ [res.field]: res.error }); else toast(res.error, 'error'); return }
    if (editingId) {
      toast(`${res.user.name}'s account was updated.`, 'success')
      close()
      return
    }
    toast(`${isStudent ? 'Student' : 'Staff'} account created for ${res.user.name}.`, 'success')
    close()
    setSearch('') // so the new account is visible
    setTab(isStudent ? 'students' : 'staff')
  }

  return (
    <div className="flex h-[calc(100svh-7.5rem)] min-h-[460px] flex-col gap-3 lg:h-[calc(100svh-3.5rem)]">
      <div className="shrink-0">
        <PageHeader title="Users" subtitle="Students and staff accounts on the platform." icon={UsersIcon}>
          <div className="flex flex-wrap items-center gap-2">
            <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={importCsv} />
            <button type="button" onClick={() => fileInputRef.current?.click()} className="btn-secondary btn-sm h-8 px-3 text-xs"><Upload size={13} /> Import CSV</button>
            <button onClick={() => openCreate('student')} className="btn-primary btn-sm h-8 px-3 text-xs"><UserPlus size={13} /> Add student</button>
            <button onClick={() => openCreate('staff')} className="btn-secondary btn-sm h-8 px-3 text-xs"><UserPlus size={13} /> Add staff</button>
          </div>
        </PageHeader>
      </div>

      <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs value={tab} onChange={(next) => { setTab(next); setPage(1) }} tabs={[
          { key: 'students', label: 'Students', count: found.students.length },
          { key: 'unassigned', label: 'No supervisor', count: found.unassigned.length },
          { key: 'staff', label: 'Staff', count: found.staff.length },
        ]} />
        <div className="flex flex-wrap items-center gap-2">
          <SessionFilter
            value={sessionId}
            onChange={(id, s) => { setSessionId(id); setActiveSession(s); setPage(1) }}
          />
          <SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1) }} label="Search users" placeholder="Name, matrix no., course..." className="sm:w-56" />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)]">
        <div className="table-wrap flex-1 overflow-y-auto">
          {tab === 'unassigned' && unassigned.length === 0 ? (
            <EmptyState icon={UserCheck} title="Every student has a supervisor" message="New students without one will appear here." />
          ) : found[tab].length === 0 ? (
            <EmptyState icon={UsersIcon} title="No matches" message={`Nobody in this list matches “${search.trim()}”.`}
              action={<button onClick={() => setSearch('')} className="btn-secondary btn-sm">Clear search</button>} />
          ) : tab !== 'staff' ? (
            <table className="card-table w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="w-10 pl-4 pr-1 py-2.5 text-center font-medium">#</th>
                  <th className="px-4 py-2.5 font-medium">Student</th>
                  <th className="px-4 py-2.5 font-medium">Matrix no.</th>
                  <th className="px-4 py-2.5 font-medium">Course</th>
                  <th className="px-4 py-2.5 font-medium">Supervisor</th>
                  <th className="px-4 py-2.5 font-medium">Placement</th>
                  <th className="py-2.5 pr-3"><span className="sr-only">Edit</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pagedList.map((s, idx) => {
                  const user = lookups.userById(s.user_id)
                  const supervisor = s.supervisor_id ? lookups.userOfStaff(s.supervisor_id) : null
                  const placement = placementOf(s.student_id)
                  const rowNum = (safePage - 1) * PAGE_SIZE + idx + 1
                  return (
                    <tr key={s.student_id} className="transition-colors hover:bg-slate-50">
                      <td className="w-10 pl-4 pr-1 py-2.5 text-center text-xs tabular-nums text-muted">{rowNum}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={user?.name} size={32} />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">{user?.name}</p>
                            <p className="inline-flex items-center gap-1 truncate text-xs text-muted"><Mail size={11} /> {user?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td data-label="Matrix no." className="px-4 py-2.5 font-mono text-xs text-slate-600">{s.matrix_no}</td>
                      <td data-label="Course" className="px-4 py-2.5 text-slate-600">{s.course}</td>
                      <td data-label="Supervisor" className="px-4 py-2.5 text-slate-600">
                        <div className="flex items-center justify-between gap-3">
                          {supervisor?.name || <span className="text-muted">Unassigned</span>}
                          <button
                            type="button"
                            onClick={() => openAssign(s)}
                            className="btn-secondary btn-sm shrink-0"
                            aria-label={`${supervisor ? 'Change' : 'Assign'} supervisor for ${user?.name}`}
                          >
                            {supervisor ? 'Change' : 'Assign'}
                          </button>
                        </div>
                      </td>
                      <td data-label="Placement" className="px-4 py-2.5">
                        {placement ? <StatusBadge status={placement} kind="internship" />
                          : <span className="text-xs text-muted">Not placed</span>}
                      </td>
                      <td className="py-2.5 pr-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/app/messages?student=${encodeURIComponent(s.user_id)}`}
                            className="btn-ghost btn-sm h-7 px-2 text-xs"
                            title={`Message ${user?.name}`}
                            aria-label={`Message ${user?.name}`}
                          >
                            <MessageSquare size={13} />
                          </Link>
                          <button type="button" onClick={() => openEdit('student', s)} className="btn-ghost btn-sm" aria-label={`Edit ${user?.name}`}><Pencil size={14} /> Edit</button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <table className="card-table w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="w-10 pl-4 pr-1 py-2.5 text-center font-medium">#</th>
                  <th className="px-4 py-2.5 font-medium">Staff</th>
                  <th className="px-4 py-2.5 font-medium">Staff no.</th>
                  <th className="px-4 py-2.5 font-medium">Department</th>
                  <th className="px-4 py-2.5 font-medium">Title</th>
                  <th className="px-4 py-2.5 font-medium">Students</th>
                  <th className="py-2.5 pr-3"><span className="sr-only">Edit</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pagedList.map((s, idx) => {
                  const user = lookups.userById(s.user_id)
                  const studentCount = studentCountOf(s.staff_id)
                  const rowNum = (safePage - 1) * PAGE_SIZE + idx + 1
                  return (
                    <tr key={s.staff_id} className="transition-colors hover:bg-slate-50">
                      <td className="w-10 pl-4 pr-1 py-2.5 text-center text-xs tabular-nums text-muted">{rowNum}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={user?.name} size={32} />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">{user?.name}</p>
                            <p className="inline-flex items-center gap-1 truncate text-xs text-muted"><Mail size={11} /> {user?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td data-label="Staff no." className="px-4 py-2.5 font-mono text-xs text-slate-600">{s.staff_no || '-'}</td>
                      <td data-label="Department" className="px-4 py-2.5 text-slate-600">{s.department}</td>
                      <td data-label="Title" className="px-4 py-2.5 text-slate-600">{s.title}</td>
                      <td data-label="Students" className="px-4 py-2.5 text-slate-600"><span className="inline-flex items-center gap-1.5"><Briefcase size={13} className="text-slate-400" /> {studentCount}</span></td>
                      <td className="py-2.5 pr-3 text-right">
                        <button type="button" onClick={() => openEdit('staff', s)} className="btn-ghost btn-sm" aria-label={`Edit ${user?.name}`}><Pencil size={14} /> Edit</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {activeList.length > PAGE_SIZE && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-xs text-muted">
            <span className="tabular-nums">
              Showing {startRow}-{endRow} of {activeList.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:border-gold-500/60 hover:text-ink disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft size={14} />
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPage(num)}
                  aria-current={num === safePage ? 'page' : undefined}
                  className={`inline-flex h-7 min-w-[28px] items-center justify-center rounded-lg border px-2 text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                    num === safePage
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-line text-muted hover:border-gold-500/60 hover:text-ink'
                  }`}
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:border-gold-500/60 hover:text-ink disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={!!assigning}
        onClose={() => setAssigning(null)}
        title={assigning?.student.supervisor_id ? 'Change supervisor' : 'Assign a supervisor'}
        description={assigning ? `${lookups.userById(assigning.student.user_id)?.name} - ${assigning.student.course}` : ''}
        size="sm"
        footer={
          <>
            <button onClick={() => setAssigning(null)} className="btn-secondary btn-sm h-8 px-3 text-xs">{lockReason ? 'Close' : 'Cancel'}</button>
            {!lockReason && (
              <BusyButton onClick={saveSupervisor} disabled={assigning?.staffId === (assigning?.student.supervisor_id || '')} className="btn-primary btn-sm h-8 px-3 text-xs"><UserCheck size={13} /> Save</BusyButton>
            )}
          </>
        }
      >
        {lockReason ? <p className="text-sm text-slate-600">{lockReason}</p> : (
          <SelectInput
            id="supervisor"
            label="Supervisor"
            value={assigning?.staffId}
            onChange={(e) => setAssigning({ ...assigning, staffId: e.target.value, error: '' })}
            options={supervisorOptions}
            placeholder="No supervisor"
            error={assigning?.error}
          />
        )}
      </Modal>

      <Modal
        open={!!account}
        onClose={close}
        title={`${editingId ? 'Edit' : 'Create'} a ${isStudent ? 'student' : 'staff'} account`}
        description={isStudent ? 'Students browse companies and apply for internships.' : 'Staff members supervise students and review applications.'}
        size="lg"
        footer={
          <>
            {editingId && <button onClick={askRemove} className="btn-danger btn-sm mr-auto h-8 px-3 text-xs"><Trash2 size={13} /> Remove</button>}
            <button onClick={close} className="btn-secondary btn-sm h-8 px-3 text-xs">Cancel</button>
            <BusyButton onClick={submit} className="btn-primary btn-sm h-8 px-3 text-xs">{editingId ? <><Save size={13} /> Save</> : <><UserPlus size={13} /> Create account</>}</BusyButton>
          </>
        }
      >
        <div className="space-y-4">
          <TextInput label="Full name" value={form.name} onChange={set('name')} error={errors.name} placeholder={isStudent ? 'e.g. Aisyah Binti Karim' : 'e.g. Dr. Aminah Yusof'} required />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} placeholder={isStudent ? 'aisyah@student.usas.edu.my' : 'aminah@usas.edu.my'} required />
            <TextInput label={editingId ? 'New temporary password' : 'Temporary password'} value={form.password} onChange={set('password')} error={errors.password} hint={editingId && 'Leave empty to keep their current password'} autoComplete="off" required={!editingId} />
          </div>
          {isStudent ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput label="Matrix number" value={form.matrix_no} onChange={set('matrix_no')} error={errors.matrix_no} placeholder="I23200001" required />
                <TextInput label="CGPA (optional)" value={form.cgpa} onChange={set('cgpa')} error={errors.cgpa} placeholder="3.50" />
              </div>
              <SelectInput label="Course" value={form.course} onChange={set('course')} options={COURSES} />
              {!editingId && <SelectInput label="Supervisor (optional)" value={form.supervisor_id} onChange={set('supervisor_id')} options={supervisorOptions} placeholder="Assign later" />}
            </>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput label="Staff number" value={form.staff_no} onChange={set('staff_no')} error={errors.staff_no} placeholder="0001" inputMode="numeric" maxLength={4} required />
              <TextInput label="Title" value={form.title} onChange={set('title')} placeholder="Lecturer" />
              <div className="sm:col-span-2">
                <SelectInput label="Department / Faculty" value={form.department} onChange={set('department')} options={DEPARTMENTS} />
              </div>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmModal confirm={confirm} onClose={() => setConfirm(null)} />

      <Modal
        open={!!importReport}
        onClose={() => setImportReport(null)}
        title="Student import"
        description="CSV header order: name,email,matrix_no,course,cgpa"
        footer={<button type="button" onClick={() => setImportReport(null)} className="btn-secondary">Close</button>}
      >
        {importReport && (
          <div className="space-y-3 text-sm">
            <p className="font-medium text-ink">{importReport.created} account{importReport.created === 1 ? '' : 's'} created.</p>
            {importReport.errors.length > 0 && (
              <div>
                <p className="font-medium text-red-700">Rows not imported</p>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                  {importReport.errors.map((message, index) => (
                    <li key={`${index}-${message}`} className="rounded-lg bg-red-50 px-3 py-1.5 text-red-800">{message}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
