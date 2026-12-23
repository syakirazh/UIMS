import { useState } from 'react'
import { Link } from 'react-router-dom'
import { UserPlus, GraduationCap } from 'lucide-react'
import AuthShell from './AuthShell'
import { TextInput, SelectInput } from '../../components/Form'
import { Spinner } from '../../components/ui'
import { useToast } from '../../components/Toast'
import { useApp } from '../../context/AppContext'
import { COURSES } from '../../../shared/constants'
import { isMatrixNo, isStudentEmail, isValidCgpa, MATRIX_NO_HINT, passwordProblem } from '../../lib/helpers'

export default function Register() {
  const { register } = useApp()
  const toast = useToast()
  const [form, setForm] = useState({
    name: '', email: '', password: '',
    matrix_no: '', course: COURSES[0], cgpa: '', phone: '',
  })
  const [confirm, setConfirm] = useState('') // typed twice, checked here and never sent
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Required'
    if (!isStudentEmail(form.email)) e.email = 'Use your USAS student email, ending in @student.usas.edu.my'
    const problem = passwordProblem(form.password, form.matrix_no, form.matrix_no)
    if (problem) e.password = problem
    else if (confirm !== form.password) e.confirm = 'The two passwords don\'t match'
    if (!isMatrixNo(form.matrix_no)) e.matrix_no = MATRIX_NO_HINT
    if (!isValidCgpa(form.cgpa)) e.cgpa = 'Enter a number from 0 to 4'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    // On success, RedirectIfAuthed (App.jsx) opens the right page
    const res = await register(form)
    if (res.ok) return
    if (res.field) setErrors((p) => ({ ...p, [res.field]: res.error }))
    else toast(res.error, 'error')
    setSubmitting(false)
  }

  return (
    <AuthShell
      tabTitle="Create account"
      title="Create your student account"
      subtitle="Register to find and apply for internship placements."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">Sign in</Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-sm font-medium text-brand-800">
          <GraduationCap size={18} /> Student registration
        </div>

        <TextInput label="Full name" name="name" value={form.name} onChange={set('name')} error={errors.name} placeholder="e.g. Aisyah Binti Karim" required />
        <TextInput label="Email" name="email" type="email" value={form.email} onChange={set('email')} error={errors.email} placeholder="you@student.usas.edu.my" required />
        <SelectInput label="Course" name="course" value={form.course} onChange={set('course')} options={COURSES} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Matrix number" name="matrix_no" value={form.matrix_no} onChange={set('matrix_no')} error={errors.matrix_no} placeholder="I23200001" hint="You sign in with this." autoComplete="username" required />
          <TextInput label="CGPA (optional)" name="cgpa" value={form.cgpa} onChange={set('cgpa')} error={errors.cgpa} placeholder="3.50" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Password" name="password" type="password" value={form.password} onChange={set('password')} error={errors.password} placeholder="••••••••" autoComplete="new-password" required />
          <TextInput label="Confirm password" name="confirm-password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} placeholder="••••••••" hint="Type it again to make sure." autoComplete="new-password" required />
        </div>

        <button type="submit" className="btn-primary w-full py-3" disabled={submitting}>
          {submitting ? <Spinner /> : <UserPlus size={18} />}
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
        <p className="text-center text-xs text-muted">Staff and administrator accounts are created internally by the university.</p>
      </form>
    </AuthShell>
  )
}
