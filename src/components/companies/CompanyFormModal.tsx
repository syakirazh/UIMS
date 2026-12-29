import { useEffect, useState } from 'react'
import { Plus, Save, Trash2 } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { Modal } from '@/components/ui/Modal'
import BusyButton from '@/components/ui/BusyButton'
import { TextInput, TextArea } from '@/components/ui/Form'
import { useToast } from '@/components/ui/Toast'

const EMPTY = { company_name: '', field_of_work: '', address: '', contact_person: '', email: '', website: '', size: '', openings: 3, salary_min: '', salary_max: '', skills: '', criteria: '', description: '' }

const toForm = (c) => ({
  company_name: c.company_name, field_of_work: c.field_of_work, address: c.address || '',
  contact_person: c.contact_person || '', email: c.email, website: c.website || '', size: c.size || '',
  openings: c.openings, salary_min: c.salary_min ?? '', salary_max: c.salary_max ?? '',
  skills: (c.skills || []).join(', '), criteria: (c.criteria || []).join('\n'), description: c.description || '',
})

// Registers a company, or edits `company` when one is given
export default function CompanyFormModal({ open, company, onClose, onRemove }: { open: boolean; company?: any; onClose: () => void; onRemove?: () => void }) {
  const { actions } = useApp()
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Every opening starts from the saved details
  useEffect(() => {
    if (!open) return
    setForm(company ? toForm(company) : EMPTY)
    setErrors({})
  }, [open])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async () => {
    const er: Record<string, string> = {}
    const minSlots = company ? 0 : 1 // 0 stops new placements at an existing company
    if (!form.company_name.trim()) er.company_name = 'Required'
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) er.email = 'Valid email required'
    if (!form.field_of_work.trim()) er.field_of_work = 'Required'
    if (String(form.openings).trim() === '' || !Number.isInteger(Number(form.openings)) || Number(form.openings) < minSlots) {
      er.openings = `Whole number, ${minSlots} or more`
    }
    if (Number(form.salary_min) < 0) er.salary_min = 'Cannot be negative'
    if (form.salary_max && Number(form.salary_max) < Number(form.salary_min)) er.salary_max = 'Must not be below the minimum'
    setErrors(er)
    if (Object.keys(er).length) return
    const res = await actions.saveCompany({
      ...form,
      skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
      criteria: form.criteria.split('\n').map((s) => s.trim()).filter(Boolean),
    }, company?.company_id)
    if (!res.ok) return res.field ? setErrors({ [res.field]: res.error }) : toast(res.error, 'error')
    toast(`${form.company_name.trim()} ${company ? 'updated' : 'registered'}.`, 'success')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={company ? 'Edit company' : 'Register a company'}
      description={company ? company.company_name : 'Add a new host company to the platform.'}
      size="lg"
      footer={
        <>
          {company && <button onClick={onRemove} className="btn-danger mr-auto"><Trash2 size={16} /> Remove</button>}
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <BusyButton onClick={submit} className="btn-primary">{company ? <><Save size={16} /> Save</> : <><Plus size={16} /> Register</>}</BusyButton>
        </>
      }
    >
      <div className="space-y-4">
        <TextInput label="Company name" value={form.company_name} onChange={set('company_name')} error={errors.company_name} placeholder="e.g. TechNova Solutions Sdn Bhd" required />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Field of work" value={form.field_of_work} onChange={set('field_of_work')} error={errors.field_of_work} placeholder="Software Development" required />
          <TextInput label="Location" value={form.address} onChange={set('address')} placeholder="Cyberjaya, Selangor" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Contact person" value={form.contact_person} onChange={set('contact_person')} placeholder="Full name" />
          <TextInput label="Contact email" type="email" value={form.email} onChange={set('email')} error={errors.email} placeholder="hr@company.com" required />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextInput label="Website" value={form.website} onChange={set('website')} placeholder="company.com" />
          <TextInput label="Company size" value={form.size} onChange={set('size')} placeholder="200 employees" />
          <TextInput label="Intake slots" type="number" value={form.openings} onChange={set('openings')} error={errors.openings} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Min allowance (RM/mo)" type="number" value={form.salary_min} onChange={set('salary_min')} error={errors.salary_min} placeholder="1000" />
          <TextInput label="Max allowance (RM/mo)" type="number" value={form.salary_max} onChange={set('salary_max')} error={errors.salary_max} placeholder="1500" />
        </div>
        <TextInput label="Skills they value (comma separated)" value={form.skills} onChange={set('skills')} placeholder="React, Node.js, SQL" />
        <TextArea label="Internship description" value={form.description} onChange={set('description')} rows={3} placeholder="Describe the internship opportunities at this company…" />
        <TextArea label="Selection criteria (one per line)" value={form.criteria} onChange={set('criteria')} rows={3} placeholder={'Pursuing CS or IT\nFamiliar with React & Git\nGood communication'} />
      </div>
    </Modal>
  )
}
