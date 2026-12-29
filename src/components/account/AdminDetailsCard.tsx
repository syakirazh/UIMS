'use client'

import { useState } from 'react'
import { Check, Pencil, UserCog, X } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { TextInput } from '@/components/ui/Form'
import BusyButton from '@/components/ui/BusyButton'
import { useToast } from '@/components/ui/Toast'

export default function AdminDetailsCard() {
  const { currentUser, actions } = useApp()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', username: '', email: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setErrors({})
  }

  const openEditor = () => {
    setForm({ name: currentUser.name, username: currentUser.username, email: currentUser.email })
    setErrors({})
    setOpen(true)
  }

  const save = async () => {
    const er: Record<string, string> = {}
    if (!form.name.trim()) er.name = 'Required'
    if (!form.username.trim()) er.username = 'Required'
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) er.email = 'Valid email required'
    if (Object.keys(er).length) return setErrors(er)
    const res = await actions.updateOwnDetails(form)
    if (!res.ok) return res.field ? setErrors({ [res.field]: res.error }) : toast(res.error, 'error')
    setOpen(false)
    toast('Details updated.', 'success')
  }

  return (
    <section className="rounded-xl border border-line bg-surface px-4 py-3.5" aria-labelledby="details-heading">
      <div className="flex items-center justify-between gap-2">
        <h3 id="details-heading" className="flex items-center gap-2 text-sm font-semibold text-ink">
          <UserCog size={15} className="text-muted" /> Account details
        </h3>
        {!open ? (
          <button
            type="button"
            onClick={openEditor}
            className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted transition-colors hover:bg-slate-100 hover:text-ink cursor-pointer"
          >
            <Pencil size={12} /> Edit
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted transition-colors hover:bg-slate-100 hover:text-ink cursor-pointer"
            >
              <X size={12} /> Cancel
            </button>
            <BusyButton onClick={save} className="btn-primary h-7 px-2.5 text-xs">
              <Check size={12} /> Save
            </BusyButton>
          </div>
        )}
      </div>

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
          <div className="space-y-3 p-1">
            <TextInput label="Full name" name="name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} required />
            <TextInput label="Username" name="username" autoComplete="username" value={form.username} onChange={set('username')} error={errors.username} hint="You sign in with this." required />
            <TextInput label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} required />
          </div>
        </div>
      </div>
    </section>
  )
}
