import { useState } from 'react'
import { KeyRound, Save } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { TextInput } from './Form'
import { useToast } from './Toast'
import { cn } from '../lib/helpers'
import { useBusy } from '../lib/useBusy'

const EMPTY = { current: '', next: '', confirm: '' }

// Change password, on My Profile for every role
export default function PasswordCard() {
  const { actions, currentUser } = useApp()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors({}) }
  const close = () => { setOpen(false); setForm(EMPTY); setErrors({}) }

  const [save, busy] = useBusy(async () => {
    if (form.next !== form.confirm) return setErrors({ confirm: 'The two new passwords don\'t match' })
    const res = await actions.changePassword(form.current, form.next)
    if (!res.ok) return res.field ? setErrors({ [res.field]: res.error }) : toast(res.error, 'error')
    close()
    toast('Password changed.', 'success')
  })

  return (
    <section className="card p-6" aria-labelledby="password-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="password-heading" className="flex items-center gap-2 font-semibold text-ink"><KeyRound size={18} className="text-brand-600" /> Password</h3>
        {!open && !currentUser?.is_demo && <button type="button" onClick={() => setOpen(true)} className="btn-secondary btn-sm">Change password</button>}
      </div>
      {currentUser?.is_demo && <p className="mt-2 text-sm text-muted">This is a demo account. Visitors share its password, so it can't be changed.</p>}
      {open && (
        <form onSubmit={(e) => { e.preventDefault(); save() }} className="mt-4 max-w-md space-y-4">
          <TextInput label="Current password" name="current-password" type="password" autoComplete="current-password" value={form.current} onChange={set('current')} error={errors.current} required />
          <TextInput label="New password" name="new-password" type="password" autoComplete="new-password" value={form.next} onChange={set('next')} error={errors.next} hint="At least 8 characters" required />
          <TextInput label="Repeat new password" name="confirm-password" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} required />
          <div className="flex gap-3">
            <button type="button" onClick={close} className="btn-secondary">Cancel</button>
            <button type="submit" aria-busy={busy} aria-disabled={busy || undefined} className={cn('btn-primary', busy && 'cursor-progress opacity-60')}><Save size={16} /> Save password</button>
          </div>
        </form>
      )}
    </section>
  )
}
