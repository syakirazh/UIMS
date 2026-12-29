import { useState } from 'react'
import { Users as UsersIcon, UserPlus, UserCheck, Mail, Briefcase, Pencil, Save, Trash2 } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, Avatar, StatusBadge, EmptyState } from '../../components/ui'
import FilterTabs from '../../components/FilterTabs'
import { Modal } from '../../components/Modal'
import ConfirmModal from '../../components/ConfirmModal'
import BusyButton from '../../components/BusyButton'
import DemoBadge from '../../components/DemoBadge'
import { TextInput, SelectInput } from '../../components/Form'
import SearchBox from '../../components/SearchBox'
import { useToast } from '../../components/Toast'
import { isMatrixNo, isStaffNo, isValidCgpa, MATRIX_NO_HINT, passwordProblem, STAFF_NO_HINT, matchesSearch, primaryInternship, temporaryPassword } from '../../lib/helpers'
import { COURSES, DEPARTMENTS } from '../../../shared/constants'
import { DEMO_EMAIL_HINT, DEMO_MATRIX_NO_HINT, DEMO_STAFF_NO_HINT } from '../../../shared/demo'

const EMPTY = {
  name: '', username: '', email: '', password: '',
  staff_no: '', department: DEPARTMENTS[0], title: 'Lecturer', // staff only
  matrix_no: '', course: COURSES[0], cgpa: '', supervisor_id: '', // student only
}

export default function Users() {
  const { data, currentUser, lookups, queries, actions } = useApp()
  const toast = useToast()
  const [tab, setTab] = useState('students') // 'students' | 'unassigned' | 'staff'
  const [search, setSearch] = useState('')
  const [account, setAccount] = useState(null) // open form: { type: 'student' | 'staff', userId (when editing) }
  const [confirm, setConfirm] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [assigning, setAssigning] = useState(null) // { student, staffId, error }

  const placementOf = (studentId) => primaryInternship(data.internships.filter((i) => i.student_id === studentId))?.status
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const unassigned = data.students.filter((s) => !s.supervisor_id)
  const findStudent = (s) => {
    const user = lookups.userById(s.user_id)
    return matchesSearch(search, user?.name, user?.username, user?.email, s.matrix_no, s.course, lookups.userOfStaff(s.supervisor_id)?.name)
  }
  const findStaff = (s) => {
    const user = lookups.userById(s.user_id)
    return matchesSearch(search, user?.name, user?.username, user?.email, s.staff_no, s.department, s.title)
  }
  const found = { students: data.students.filter(findStudent), unassigned: unassigned.filter(findStudent), staff: data.staff.filter(findStaff) }
  const studentCountOf = (staffId) => data.students.filter((s) => s.supervisor_id === staffId).length
  // Demo students only get demo lecturers, and real students only real ones
  const supervisorOptions = (forDemo) => data.staff.filter((s) => !!lookups.userById(s.user_id)?.is_demo === !!forDemo).map((s) => {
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
  const isNewDemo = currentUser?.is_demo && !editingId // a demo administrator makes demo accounts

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
    const er = {}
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
    <div className="space-y-6">
      <PageHeader title="Users" subtitle="Students and staff accounts on the platform." icon={UsersIcon}>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => openCreate('student')} className="btn-primary"><UserPlus size={18} /> Create student</button>
          <button onClick={() => openCreate('staff')} className="btn-primary"><UserPlus size={18} /> Create staff</button>
        </div>
      </PageHeader>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs value={tab} onChange={setTab} tabs={[
          { key: 'students', label: 'Students', count: found.students.length },
          { key: 'unassigned', label: 'No supervisor', count: found.unassigned.length },
          { key: 'staff', label: 'Staff', count: found.staff.length },
        ]} />
        <SearchBox value={search} onChange={setSearch} label="Search users" placeholder="Name, matrix no., course…" className="sm:w-72" />
      </div>

      <div className="card overflow-hidden">
        <div className="table-wrap">
          {tab === 'unassigned' && unassigned.length === 0 ? (
            <EmptyState icon={UserCheck} title="Every student has a supervisor" message="New students without one will appear here." />
          ) : found[tab].length === 0 ? (
            <EmptyState icon={UsersIcon} title="No matches" message={`Nobody in this list matches “${search.trim()}”.`}
              action={<button onClick={() => setSearch('')} className="btn-secondary">Clear search</button>} />
          ) : tab !== 'staff' ? (
            <table className="card-table w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
                  <th className="px-5 py-3 font-semibold">Student</th>
                  <th className="px-5 py-3 font-semibold">Matrix no.</th>
                  <th className="px-5 py-3 font-semibold">Course</th>
                  <th className="px-5 py-3 font-semibold">Supervisor</th>
                  <th className="px-5 py-3 font-semibold">Placement</th>
                  <th className="py-3 pr-3"><span className="sr-only">Edit</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {found[tab].map((s) => {
                  const user = lookups.userById(s.user_id)
                  const supervisor = s.supervisor_id ? lookups.userOfStaff(s.supervisor_id) : null
                  const placement = placementOf(s.student_id)
                  return (
                    <tr key={s.student_id} className="transition-colors hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={user?.name} size={34} />
                          <div className="min-w-0">
                            <p className="flex items-center gap-2 font-medium text-ink"><span className="truncate">{user?.name}</span> <DemoBadge of={user} /></p>
                            <p className="inline-flex items-center gap-1 truncate text-xs text-muted"><Mail size={11} /> {user?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td data-label="Matrix no." className="px-5 py-3 font-mono text-xs text-slate-600">{s.matrix_no}</td>
                      <td data-label="Course" className="px-5 py-3 text-slate-600">{s.course}</td>
                      <td data-label="Supervisor" className="px-5 py-3 text-slate-600">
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
                      <td data-label="Placement" className="px-5 py-3">
                        {placement ? <StatusBadge status={placement} kind="internship" />
                          : <span className="text-xs text-muted">Not placed</span>}
                      </td>
                      <td className="py-3 pr-3 text-right">
                        <button type="button" onClick={() => openEdit('student', s)} className="btn-ghost btn-sm" aria-label={`Edit ${user?.name}`}><Pencil size={14} /> Edit</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <table className="card-table w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
                  <th className="px-5 py-3 font-semibold">Staff</th>
                  <th className="px-5 py-3 font-semibold">Staff no.</th>
                  <th className="px-5 py-3 font-semibold">Department</th>
                  <th className="px-5 py-3 font-semibold">Title</th>
                  <th className="px-5 py-3 font-semibold">Students</th>
                  <th className="py-3 pr-3"><span className="sr-only">Edit</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {found.staff.map((s) => {
                  const user = lookups.userById(s.user_id)
                  const studentCount = studentCountOf(s.staff_id)
                  return (
                    <tr key={s.staff_id} className="transition-colors hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={user?.name} size={34} />
                          <div className="min-w-0">
                            <p className="flex items-center gap-2 font-medium text-ink"><span className="truncate">{user?.name}</span> <DemoBadge of={user} /></p>
                            <p className="inline-flex items-center gap-1 truncate text-xs text-muted"><Mail size={11} /> {user?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td data-label="Staff no." className="px-5 py-3 font-mono text-xs text-slate-600">{s.staff_no || '—'}</td>
                      <td data-label="Department" className="px-5 py-3 text-slate-600">{s.department}</td>
                      <td data-label="Title" className="px-5 py-3 text-slate-600">{s.title}</td>
                      <td data-label="Students" className="px-5 py-3 text-slate-600"><span className="inline-flex items-center gap-1.5"><Briefcase size={13} className="text-slate-400" /> {studentCount}</span></td>
                      <td className="py-3 pr-3 text-right">
                        <button type="button" onClick={() => openEdit('staff', s)} className="btn-ghost btn-sm" aria-label={`Edit ${user?.name}`}><Pencil size={14} /> Edit</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal
        open={!!assigning}
        onClose={() => setAssigning(null)}
        title={assigning?.student.supervisor_id ? 'Change supervisor' : 'Assign a supervisor'}
        description={assigning ? `${lookups.userById(assigning.student.user_id)?.name} · ${assigning.student.course}` : ''}
        footer={
          <>
            <button onClick={() => setAssigning(null)} className="btn-secondary">{lockReason ? 'Close' : 'Cancel'}</button>
            {!lockReason && (
              <BusyButton onClick={saveSupervisor} disabled={assigning?.staffId === (assigning?.student.supervisor_id || '')} className="btn-primary"><UserCheck size={16} /> Save</BusyButton>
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
            options={assigning ? supervisorOptions(lookups.userById(assigning.student.user_id)?.is_demo) : []}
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
            {editingId && <button onClick={askRemove} className="btn-danger mr-auto"><Trash2 size={16} /> Remove</button>}
            <button onClick={close} className="btn-secondary">Cancel</button>
            <BusyButton onClick={submit} className="btn-primary">{editingId ? <><Save size={16} /> Save</> : <><UserPlus size={16} /> Create account</>}</BusyButton>
          </>
        }
      >
        <div className="space-y-4">
          <TextInput label="Full name" value={form.name} onChange={set('name')} error={errors.name} placeholder={isStudent ? 'e.g. Aisyah Binti Karim' : 'e.g. Dr. Aminah Yusof'} required />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} placeholder={isNewDemo ? 'name@example.com' : isStudent ? 'aisyah@student.usas.edu.my' : 'aminah@usas.edu.my'} hint={isNewDemo && DEMO_EMAIL_HINT} required />
            <TextInput label={editingId ? 'New temporary password' : 'Temporary password'} value={form.password} onChange={set('password')} error={errors.password} hint={editingId && 'Leave empty to keep their current password'} autoComplete="off" required={!editingId} />
          </div>
          {isStudent ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput label="Matrix number" value={form.matrix_no} onChange={set('matrix_no')} error={errors.matrix_no} placeholder={isNewDemo ? 'I99000001' : 'I23200001'} hint={isNewDemo && DEMO_MATRIX_NO_HINT} required />
                <TextInput label="CGPA (optional)" value={form.cgpa} onChange={set('cgpa')} error={errors.cgpa} placeholder="3.50" />
              </div>
              <SelectInput label="Course" value={form.course} onChange={set('course')} error={errors.course} options={COURSES} />
              {!editingId && <SelectInput label="Supervisor (optional)" value={form.supervisor_id} onChange={set('supervisor_id')} error={errors.supervisor_id} options={supervisorOptions(currentUser?.is_demo)} placeholder="Assign later" />}
            </>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput label="Staff number" value={form.staff_no} onChange={set('staff_no')} error={errors.staff_no} placeholder={isNewDemo ? '9001' : '0001'} hint={isNewDemo && DEMO_STAFF_NO_HINT} inputMode="numeric" maxLength={4} required />
              <TextInput label="Title" value={form.title} onChange={set('title')} error={errors.title} placeholder="Lecturer" />
              <div className="sm:col-span-2">
                <SelectInput label="Department / Faculty" value={form.department} onChange={set('department')} error={errors.department} options={DEPARTMENTS} />
              </div>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmModal confirm={confirm} onClose={() => setConfirm(null)} />
    </div>
  )
}
