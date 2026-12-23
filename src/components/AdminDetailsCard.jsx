import { useState } from 'react'
import { Pencil, Save, UserCog } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { TextInput } from './Form'
import BusyButton from './BusyButton'
import { useToast } from './Toast'

// An administrator's own name, username and email, on My Profile
export default function AdminDetailsCard() {
  const { currentUser, actions } = useApp()
  const toast = useToast()
  const [form, setForm] = useState(null) // null while closed
  const [errors, setErrors] = useState({})

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors({}) }
  const open = () => {
    setForm({ name: currentUser.name, username: currentUser.username, email: currentUser.email })
    setErrors({})
  }

  const save = async () => {
    const er = {}
    if (!form.name.trim()) er.name = 'Required'
    if (!form.username.trim()) er.username = 'Required'
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) er.email = 'Valid email required'
    if (Object.keys(er).length) return setErrors(er)
    const res = await actions.updateOwnDetails(form)
    if (!res.ok) return res.field ? setErrors({ [res.field]: res.error }) : toast(res.error, 'error')
    setForm(null)
    toast('Details updated.', 'success')
  }

  return (
    <section className="card p-6" aria-labelledby="details-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="details-heading" className="flex items-center gap-2 font-semibold text-ink"><UserCog size={18} className="text-brand-600" /> Account details</h3>
        {!form && <button type="button" onClick={open} className="btn-secondary btn-sm"><Pencil size={14} /> Edit details</button>}
      </div>
      {form && (
        <div className="mt-4 max-w-md space-y-4">
          <TextInput label="Full name" name="name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} required />
          <TextInput label="Username" name="username" autoComplete="username" value={form.username} onChange={set('username')} error={errors.username} hint="You sign in with this." required />
          <TextInput label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} required />
          <div className="flex gap-3">
            <button type="button" onClick={() => setForm(null)} className="btn-secondary">Cancel</button>
            <BusyButton onClick={save} className="btn-primary"><Save size={16} /> Save details</BusyButton>
          </div>
        </div>
      )}
    </section>
  )
}
