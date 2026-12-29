'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, KeyRound, LogOut, X } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { TextInput } from '@/components/ui/Form'
import { useToast } from '@/components/ui/Toast'
import { USE_SERVER } from '@/lib/runtimeMode'

const EMPTY = { current: '', next: '', confirm: '' }

export default function PasswordCard() {
  const { actions, currentUser, logoutAll } = useApp()
  const toast = useToast()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setErrors({})
  }
  const close = () => {
    setOpen(false)
    setForm(EMPTY)
    setErrors({})
  }

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (form.next !== form.confirm) return setErrors({ confirm: "The two new passwords don't match" })
    const res = await actions.changePassword(form.current, form.next)
    if (!res.ok) return res.field ? setErrors({ [res.field]: res.error }) : toast(res.error, 'error')
    close()
    toast('Password changed.', 'success')
  }

  const signOutEverywhere = async () => {
    const res = await logoutAll?.()
    if (res && res.ok === false) return toast(res.error, 'error')
    router.push('/login')
  }

  const vcStudent = USE_SERVER && currentUser?.role === 'student' && !currentUser?.is_demo

  return (
    <section className="rounded-xl border border-line bg-surface px-4 py-3.5" aria-labelledby="password-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="password-heading" className="flex items-center gap-2 text-sm font-semibold text-ink">
          <KeyRound size={15} className="text-muted" /> Password
        </h3>
        {!currentUser?.is_demo && !vcStudent && (
          !open ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex h-7 items-center rounded-lg px-2 text-xs font-medium text-muted transition-colors hover:bg-slate-100 hover:text-ink cursor-pointer"
              >
                Change password
              </button>
              {USE_SERVER && (
                <button
                  type="button"
                  onClick={signOutEverywhere}
                  className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <LogOut size={12} /> Sign out everywhere
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={close}
                className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted transition-colors hover:bg-slate-100 hover:text-ink cursor-pointer"
              >
                <X size={12} /> Cancel
              </button>
              <button
                type="button"
                onClick={() => void submit()}
                className="btn-primary h-7 px-2.5 text-xs"
              >
                <Check size={12} /> Save
              </button>
            </div>
          )
        )}
      </div>

      {vcStudent && (
        <p className="mt-1 text-xs text-muted">
          Managed by Virtual Campus.{' '}
          <a href="https://vcampus.usas.edu.my/" target="_blank" rel="noreferrer" className="font-semibold text-brand-600 hover:text-gold-600">
            Change it there
          </a>
          .
        </p>
      )}
      {currentUser?.is_demo && <p className="mt-1 text-xs text-muted">Demo account password can't be changed.</p>}

      <div
        style={{
          display: 'grid',
          gridTemplateRows: open ? '1fr' : '0fr',
          opacity: open ? 1 : 0,
          marginTop: open ? 12 : 0,
          transition: 'grid-template-rows 300ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease, margin-top 300ms ease',
        }}
      >
        <div className="overflow-hidden">
          <form onSubmit={submit} className="space-y-3 p-1">
            <TextInput label="Current password" name="current-password" type="password" autoComplete="current-password" value={form.current} onChange={set('current')} error={errors.current} required />
            <TextInput label="New password" name="new-password" type="password" autoComplete="new-password" value={form.next} onChange={set('next')} error={errors.next} hint="At least 8 characters" required />
            <TextInput label="Repeat new password" name="confirm-password" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} required />
          </form>
        </div>
      </div>
    </section>
  )
}
