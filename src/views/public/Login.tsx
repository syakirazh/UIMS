import { useEffect, useState } from 'react'
import { LogIn, AlertCircle, GraduationCap, UserCheck, Shield } from 'lucide-react'
import AuthShell from './AuthShell'
import { TextInput } from '@/components/ui/Form'
import { Spinner } from '@/components/ui/Primitives'
import DemoAccounts from '@/components/demo/DemoAccounts'
import { useApp } from '../../context/AppContext'
import { USE_SERVER } from '../../lib/runtimeMode'

const QUICK_DEMO = [
  { label: 'Student', id: 'I21200001', icon: GraduationCap },
  { label: 'Supervisor', id: '0002', icon: UserCheck },
  { label: 'Coordinator', id: 'admin', icon: Shield },
]

const SHOW_QUICK_DEMO =
  process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_SHOW_DEMO === 'true'

const SIGN_IN_LABELS = [
  'Signing in...',
  'Verifying with Virtual Campus...',
  'Opening your workspace...',
]

export default function Login() {
  const { login, demo } = useApp()

  const [form, setForm] = useState({ id: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [statusIndex, setStatusIndex] = useState(0)

  useEffect(() => {
    if (!submitting) {
      setStatusIndex(0)
      return undefined
    }
    const timer = setInterval(() => {
      setStatusIndex((prev) => Math.min(prev + 1, SIGN_IN_LABELS.length - 1))
    }, 1800)
    return () => clearInterval(timer)
  }, [submitting])

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    // On success, RedirectIfAuthed opens the right page
    const res = await login(form.id, form.password)
    if (res.ok) return
    setError(res.error)
    setSubmitting(false)
  }

  const demoLogin = async (id: string) => {
    setError('')
    setSubmitting(true)
    setForm({ id, password: '' })
    const res = await login(id, 'uims2026')
    if (res.ok) return
    setError(res.error)
    setSubmitting(false)
  }

  return (
    <AuthShell
      tabTitle="Sign in"
      title="Welcome back"
      subtitle="Sign in to manage your internship journey."
    >
      <form onSubmit={submit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
            <AlertCircle size={18} className="shrink-0" />
            {error}
          </div>
        )}
        <TextInput
          label="Matrix or staff number"
          name="id"
          placeholder="e.g. I23200001 or 0001"
          value={form.id}
          onChange={update}
          autoComplete="username"
          required
        />
        <TextInput
          label="Password"
          name="password"
          type="password"
          placeholder="Enter your password"
          value={form.password}
          onChange={update}
          autoComplete="current-password"
          required
        />
        <button type="submit" className="btn-primary h-9 w-full text-xs" disabled={submitting}>
          {submitting ? <Spinner /> : <LogIn size={14} />}
          <span>{submitting ? SIGN_IN_LABELS[statusIndex] : 'Sign in'}</span>
        </button>
        <p className="text-center text-xs leading-relaxed text-muted">
          Use your USAS Virtual Campus account to sign in. Staff can use their UIMS username.
        </p>
      </form>

      {!USE_SERVER ? (
        <DemoAccounts demo={demo} />
      ) : SHOW_QUICK_DEMO ? (
        <div className="mt-5 border-t border-line pt-4">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted">
            Quick demo
          </p>
          <div className="grid grid-cols-3 gap-2">
            {QUICK_DEMO.map(({ label, id, icon: Icon }) => (
              <button
                key={id}
                type="button"
                disabled={submitting}
                onClick={() => demoLogin(id)}
                className="btn-secondary btn-sm h-8 justify-center gap-1.5 px-2 text-xs"
              >
                <Icon size={13} className="shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </AuthShell>
  )
}
