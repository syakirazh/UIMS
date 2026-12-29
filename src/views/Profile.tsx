import { useState } from 'react'
import { Check, Pencil, ShieldCheck, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { Avatar, SkillTag } from '@/components/ui/Primitives'
import { TextArea, TextInput } from '@/components/ui/Form'
import BusyButton from '@/components/ui/BusyButton'
import { usePageTitle } from '@/lib/usePageTitle'
import { useLanguage } from '@/lib/translations'
import ResumeCard from '@/components/students/ResumeCard'
import PasswordCard from '@/components/account/PasswordCard'
import AdminDetailsCard from '@/components/account/AdminDetailsCard'
import PdpaNoticeCard from '@/components/account/PdpaNoticeCard'
import CgpaTrendChart from '@/components/students/CgpaTrendChart'
import { useToast } from '@/components/ui/Toast'
import { ROLES } from '../../shared/constants'
import { isCancelled } from '../lib/helpers'

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0 py-2.5">
      <dt className="text-[11px] font-medium text-muted">{label}</dt>
      <dd className="mt-0.5 truncate text-sm font-medium text-ink">{value || '-'}</dd>
    </div>
  )
}

export default function Profile() {
  const { currentUser, profile, role, lookups, queries, actions } = useApp()
  const toast = useToast()
  const { translate } = useLanguage()
  usePageTitle('My profile')
  const [editingBio, setEditingBio] = useState(false)
  const [bioForm, setBioForm] = useState({ bio: '', skills: '', phone: '' })

  const openBioEdit = () => {
    setBioForm({
      bio: profile?.bio || '',
      skills: (profile?.skills || []).join(', '),
      phone: profile?.phone || '',
    })
    setEditingBio(true)
  }

  const saveBio = async () => {
    const res = await actions.updateStudentProfile(profile.student_id, {
      phone: bioForm.phone.trim(),
      cgpa: profile.cgpa ?? '',
      bio: bioForm.bio,
      skills: bioForm.skills.split(',').map((s) => s.trim()).filter(Boolean),
    })
    if (!res.ok) return toast(res.error || 'Could not update profile.', 'error')
    setEditingBio(false)
    toast('Profile details updated.', 'success')
  }

  const isStudent = role === ROLES.STUDENT
  const isStaff = role === ROLES.STAFF
  const roleTag = isStaff ? 'Staff' : isStudent ? 'Student' : 'Administrator'

  const myStudents = isStaff ? queries.myStudents(profile.staff_id) : []
  const supervisedInternships = isStaff ? queries.internshipsBySupervisor(profile.staff_id).filter((i) => !isCancelled(i)) : []
  const cgpaHistory = isStudent ? queries.academicHistoryForStudent(profile.student_id) : []
  const gradedHistory = cgpaHistory.filter((r) => r.cgpa > 0 || r.gpa > 0)
  const latestResult = gradedHistory[gradedHistory.length - 1] || null

  const identityLabel = isStudent
    ? profile.matrix_no
    : isStaff
      ? profile.staff_no
      : currentUser.email

  const needsPdpa = isStudent && !profile?.pdpa_consent_at

  const acceptPdpa = async () => {
    const res = await actions.acceptPdpaNotice()
    if (res.ok) toast('Privacy notice acknowledged.', 'success')
    else toast(res.error || 'Could not save your acknowledgement.', 'error')
  }

  return (
    <div className="space-y-5">
      {/* Require PDPA acknowledgement up front before showing student profile content */}
      {needsPdpa ? (
        <div className="flex min-h-[65vh] items-center justify-center">
          <div className="w-full max-w-md space-y-5 rounded-2xl border border-line bg-surface p-6 text-center shadow-[var(--shadow-card)] sm:p-8">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-gold-500/30 bg-gold-500/10 text-gold-600">
              <ShieldCheck size={20} />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-lg font-bold tracking-tight text-ink">
                Privacy &amp; PDPA Notice
              </h1>
              <p className="text-xs leading-relaxed text-muted sm:text-sm">
                UIMS only keeps academic and placement data needed for industrial training. IC numbers and home addresses are excluded. You may request account removal or anonymization via your faculty administrator.
              </p>
            </div>
            <BusyButton onClick={acceptPdpa} className="btn-primary h-9 w-full px-4 text-xs font-semibold">
              Acknowledge &amp; continue
            </BusyButton>
          </div>
        </div>
      ) : (
        <>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="rounded-full p-0.5 ring-2 ring-gold-500/40">
            <Avatar name={currentUser.name} size={48} />
          </div>
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-bold tracking-tight text-ink">
              {currentUser.name}
            </h1>
            <p className="mt-0.5 text-xs tabular-nums text-muted">{identityLabel}</p>
          </div>
        </div>

        {isStudent && (
          <div className="flex shrink-0 items-center gap-5 border-l border-line pl-5">
            <div>
              <p className="text-[11px] font-medium text-muted">CGPA</p>
              <p className="font-display text-lg font-bold tabular-nums text-ink">
                {profile.cgpa ?? latestResult?.cgpa ?? '-'}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-muted">Latest GPA</p>
              <p
                className={`font-display text-lg font-bold tabular-nums ${
                  !latestResult
                    ? 'text-ink'
                    : latestResult.gpa >= 3.5
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : latestResult.gpa >= 2.5
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {latestResult ? latestResult.gpa.toFixed(2) : '-'}
              </p>
            </div>
          </div>
        )}
      </div>

      {isStudent && (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="rounded-xl border border-line bg-surface px-4 py-1 lg:col-span-5">
              <dl className="divide-y divide-line/60">
                <DetailRow label={translate('profile.course')} value={profile.course} />
                <DetailRow
                  label={translate('profile.supervisor')}
                  value={profile.supervisor_id ? (lookups.userOfStaff(profile.supervisor_id)?.name || '-') : translate('profile.notAssigned')}
                />
                <DetailRow label={translate('profile.phone')} value={profile.phone || translate('profile.notProvided')} />
              </dl>
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-xl border border-line bg-surface px-4 py-3.5">
                <ResumeCard />
              </div>

              <section className="rounded-xl border border-line bg-surface px-4 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">{translate('profile.aboutSkills')}</h3>
                  {!editingBio ? (
                    <button
                      type="button"
                      onClick={openBioEdit}
                      className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted transition-colors hover:bg-slate-100 hover:text-ink cursor-pointer"
                    >
                      <Pencil size={12} /> {translate('action.edit')}
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingBio(false)}
                        className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted transition-colors hover:bg-slate-100 hover:text-ink cursor-pointer"
                      >
                        <X size={12} /> {translate('action.cancel')}
                      </button>
                      <BusyButton onClick={saveBio} className="btn-primary h-7 px-2.5 text-xs">
                        <Check size={12} /> {translate('action.save')}
                      </BusyButton>
                    </div>
                  )}
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateRows: editingBio ? '1fr' : '0fr',
                    opacity: editingBio ? 1 : 0,
                    marginTop: editingBio ? 10 : 0,
                    transition: 'grid-template-rows 300ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease, margin-top 300ms ease',
                  }}
                >
                  <div className="overflow-hidden">
                    <div className="space-y-3 p-1">
                      <TextInput
                        label="Phone number"
                        name="phone"
                        value={bioForm.phone}
                        onChange={(e) => setBioForm((prev) => ({ ...prev, phone: e.target.value }))}
                        placeholder="012-3456789"
                      />
                      <TextArea
                        label="About"
                        name="bio"
                        rows={3}
                        value={bioForm.bio}
                        onChange={(e) => setBioForm((prev) => ({ ...prev, bio: e.target.value }))}
                        placeholder="Briefly introduce yourself to supervisors..."
                      />
                      <TextInput
                        label="Skills (comma separated)"
                        name="skills"
                        value={bioForm.skills}
                        onChange={(e) => setBioForm((prev) => ({ ...prev, skills: e.target.value }))}
                        placeholder="React, TypeScript, SQL"
                      />
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateRows: editingBio ? '0fr' : '1fr',
                    opacity: editingBio ? 0 : 1,
                    marginTop: editingBio ? 0 : 8,
                    transition: 'grid-template-rows 300ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease, margin-top 300ms ease',
                  }}
                >
                  <div className="overflow-hidden">
                    <div className="space-y-2.5">
                      <p className="text-sm leading-relaxed text-ink/85">{profile.bio || translate('profile.noBio')}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {profile.skills?.length
                          ? profile.skills.map((s) => <SkillTag key={s}>{s}</SkillTag>)
                          : <span className="text-xs text-muted">{translate('profile.noSkills')}</span>}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>

          <CgpaTrendChart records={cgpaHistory} />

          <div className="pt-3">
            <PdpaNoticeCard consentTimestamp={profile?.pdpa_consent_at} />
          </div>
        </div>
      )}

      {isStaff && (
        <dl className="grid grid-cols-2 gap-x-6 divide-y divide-line/60 border-b border-line sm:grid-cols-4 lg:divide-y-0">
          <DetailRow label="Department" value={profile.department} />
          <DetailRow label="Title" value={profile.title} />
          <DetailRow label="Students supervised" value={myStudents.length} />
          <DetailRow label="Interns placed" value={supervisedInternships.length} />
        </dl>
      )}

      {role === ROLES.ADMIN && (
        <dl className="grid grid-cols-2 gap-x-6 rounded-xl border border-line bg-surface px-4 py-1">
          <DetailRow label="Role" value={<span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} className="text-brand-600" /> Coordinator</span>} />
          <DetailRow label="Username" value={currentUser.username} />
        </dl>
      )}

      {!isStudent && (
        <div className="space-y-4">
          <div className={`grid items-start gap-4 ${role === ROLES.ADMIN ? 'lg:grid-cols-2' : ''}`}>
            {role === ROLES.ADMIN && <AdminDetailsCard />}
            <PasswordCard />
          </div>
          <div className="pt-2">
            <PdpaNoticeCard />
          </div>
        </div>
      )}
        </>
      )}
    </div>
  )
}
