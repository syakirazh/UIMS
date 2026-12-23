import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LogIn, AlertCircle } from 'lucide-react'
import AuthShell from './AuthShell'
import { TextInput } from '../../components/Form'
import { Spinner } from '../../components/ui'
import DemoAccounts from '../../components/DemoAccounts'
import { useApp } from '../../context/AppContext'
import { USE_SERVER } from '../../lib/mode'

export default function Login() {
  const { login, demo } = useApp()

  const [form, setForm] = useState({ id: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    // On success, RedirectIfAuthed (App.jsx) opens the right page
    const res = await login(form.id, form.password)
    if (res.ok) return
    setError(res.error)
    setSubmitting(false)
  }

  return (
    <AuthShell
      tabTitle="Sign in"
      title="Welcome back"
      subtitle="Sign in to manage your internship journey."
      footer={
        <>
          New to UIMS?{' '}
          <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
            Create an account
          </Link>
        </>
      }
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
          hint="Administrators sign in with their username."
          value={form.id}
          onChange={update}
          autoComplete="username"
          required
        />
        <TextInput
          label="Password"
          name="password"
          type="password"
          placeholder="••••••••"
          value={form.password}
          onChange={update}
          autoComplete="current-password"
          required
        />
        <button type="submit" className="btn-primary w-full py-3" disabled={submitting}>
          {submitting ? <Spinner /> : <LogIn size={18} />}
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      {!USE_SERVER && <DemoAccounts demo={demo} />}
    </AuthShell>
  )
}
