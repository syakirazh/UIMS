import { useState } from 'react'
import {
  UserRound, Mail, Phone, GraduationCap, Hash, Award, BookOpen, Pencil, Save, X,
  Building2, Briefcase, Users, ShieldCheck, UserCheck,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageHeader, Avatar, SkillTag } from '../components/ui'
import ResumeCard from '../components/ResumeCard'
import PasswordCard from '../components/PasswordCard'
import ThemeCard from '../components/ThemeCard'
import AdminDetailsCard from '../components/AdminDetailsCard'
import BusyButton from '../components/BusyButton'
import { TextInput, TextArea } from '../components/Form'
import { useToast } from '../components/Toast'
import { ROLES } from '../../shared/constants'
import { cn, isCancelled, isValidCgpa } from '../lib/helpers'

function InfoCard({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4">
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><Icon size={18} /></span>
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className="truncate font-medium text-ink">{value === 0 ? 0 : value || '—'}</p>
      </div>
    </div>
  )
}

export default function Profile() {
  const { currentUser, profile, role, lookups, queries, actions } = useApp()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ phone: '', cgpa: '', bio: '', skills: '' })
  const [cgpaError, setCgpaError] = useState('')

  // Always start from the saved profile, so cancelled edits are discarded
  const edit = () => {
    setForm({
      phone: profile.phone || '',
      cgpa: String(profile.cgpa ?? ''),
      bio: profile.bio || '',
      skills: (profile.skills || []).join(', '),
    })
    setCgpaError('')
    setEditing(true)
  }

  const isStudent = role === ROLES.STUDENT
  const isStaff = role === ROLES.STAFF
  const roleTag = isStaff ? 'Staff' : isStudent ? 'Student' : 'Administrator'

  const myStudents = isStaff ? queries.myStudents(profile.staff_id) : []
  const supervisedInternships = isStaff ? queries.internshipsBySupervisor(profile.staff_id).filter((i) => !isCancelled(i)) : []

  const save = async () => {
    if (!isValidCgpa(form.cgpa)) return setCgpaError('Enter a number from 0 to 4')
    const res = await actions.updateStudentProfile(profile.student_id, {
      phone: form.phone,
      cgpa: form.cgpa.trim() ? Number(form.cgpa) : null,
      bio: form.bio,
      skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
    })
    if (!res.ok) return res.field === 'cgpa' ? setCgpaError(res.error) : toast(res.error, 'error')
    setEditing(false)
    toast('Profile updated.', 'success')
  }

  return (
    <div className="space-y-6">
      <PageHeader title="My profile" subtitle="Your account and profile details." icon={UserRound}>
        {isStudent && !editing && (
          <button onClick={edit} className="btn-secondary"><Pencil size={16} /> Edit profile</button>
        )}
        {isStudent && editing && (
          <>
            <button onClick={() => setEditing(false)} className="btn-secondary"><X size={16} /> Cancel</button>
            <BusyButton onClick={save} className="btn-primary"><Save size={16} /> Save</BusyButton>
          </>
        )}
      </PageHeader>

      <div className="card flex flex-col items-center gap-4 p-6 text-center sm:flex-row sm:text-left">
        <Avatar name={currentUser.name} size={80} />
        <div className="flex-1">
          <h2 className="text-xl font-bold text-ink">{currentUser.name}</h2>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <span className={cn('badge', isStudent ? 'bg-brand-100 text-brand-800' : isStaff ? 'bg-violet-100 text-violet-800' : 'bg-slate-200 text-slate-700')}>
              {roleTag}
            </span>
            <span className="text-sm text-muted">@{currentUser.username}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-muted sm:justify-start">
            <span className="inline-flex items-center gap-1.5"><Mail size={14} /> {currentUser.email}</span>
            {isStudent && <span className="inline-flex items-center gap-1.5"><Hash size={14} /> {profile.matrix_no}</span>}
          </div>
        </div>
      </div>

      {isStudent && (
        <>
          <ResumeCard />
          {!editing ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <InfoCard icon={GraduationCap} label="Course" value={profile.course} />
                <InfoCard icon={Hash} label="Matrix number" value={profile.matrix_no} />
                <InfoCard icon={Award} label="CGPA" value={profile.cgpa} />
                <InfoCard icon={Phone} label="Phone" value={profile.phone} />
                <InfoCard icon={UserCheck} label="Academic supervisor" value={profile.supervisor_id ? (lookups.userOfStaff(profile.supervisor_id)?.name || '—') : 'Not assigned'} />
                <InfoCard icon={Mail} label="Email" value={currentUser.email} />
              </div>

              <div className="card p-6">
                <h3 className="flex items-center gap-2 font-semibold text-ink"><BookOpen size={18} className="text-brand-600" /> About</h3>
                <p className="mt-2 text-slate-600">{profile.bio || 'No bio added yet.'}</p>
                <h3 className="mt-5 font-semibold text-ink">Skills</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {profile.skills?.length ? profile.skills.map((s) => <SkillTag key={s}>{s}</SkillTag>) : <span className="text-sm text-muted">No skills listed.</span>}
                </div>
              </div>
            </>
          ) : (
            <div className="card space-y-4 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput label="Phone" name="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="012-3456789" />
                <TextInput label="CGPA" name="cgpa" value={form.cgpa} onChange={(e) => { setForm({ ...form, cgpa: e.target.value }); setCgpaError('') }} error={cgpaError} placeholder="3.50" />
              </div>
              <TextInput label="Skills (comma separated)" name="skills" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="React, Python, SQL" />
              <TextArea label="About" name="bio" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} rows={4} hint="Your supervisor sees this, with your phone and skills, when reviewing your applications." placeholder="Tell your supervisor about yourself…" />
              <p className="text-xs text-muted">Course and matrix number are managed by your faculty and can't be edited here.</p>
            </div>
          )}
        </>
      )}

      {isStaff && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <InfoCard icon={Hash} label="Staff number" value={profile.staff_no || '—'} />
          <InfoCard icon={Building2} label="Department" value={profile.department} />
          <InfoCard icon={Briefcase} label="Title" value={profile.title} />
          <InfoCard icon={Users} label="Students supervised" value={myStudents.length} />
          <InfoCard icon={UserCheck} label="Interns placed" value={supervisedInternships.length} />
          <InfoCard icon={Mail} label="Email" value={currentUser.email} />
        </div>
      )}

      {role === ROLES.ADMIN && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <InfoCard icon={ShieldCheck} label="Role" value="System Administrator" />
            <InfoCard icon={Mail} label="Email" value={currentUser.email} />
          </div>
          <AdminDetailsCard />
        </>
      )}

      <ThemeCard />
      <PasswordCard />
    </div>
  )
}
