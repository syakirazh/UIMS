'use client'

import { useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Clock, ExternalLink, Send, Undo2, Upload } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { RESUME_STATUS } from '@shared/constants'
import { cn, formatDate, formatFileSize, resumeFileError } from '@/lib/helpers'
import { useResumeUrl } from '@/lib/useResumeUrl'
import { StatusBadge } from '@/components/ui/Primitives'
import { useToast } from '@/components/ui/Toast'

const NOTICES = {
  none: { icon: AlertCircle, tone: 'text-amber-800', text: 'Upload your PDF resume before applying (max 1 MB).' },
  [RESUME_STATUS.SUBMITTED]: { icon: Clock, tone: 'text-brand-600', text: 'Waiting for administrator review.' },
  [RESUME_STATUS.APPROVED]: { icon: CheckCircle2, tone: 'text-emerald-700', text: 'Approved. Ready to apply.', unsupervised: 'Approved. Waiting for an academic supervisor.' },
  [RESUME_STATUS.REJECTED]: { icon: AlertCircle, tone: 'text-red-600', text: 'Needs changes. Upload a revised PDF.' },
}

const UPDATE_TEXT = {
  [RESUME_STATUS.SUBMITTED]: 'New version under review. Your approved resume still counts.',
  [RESUME_STATUS.REJECTED]: 'New version needs changes. Your approved resume still counts.',
}

function ResumeFile({ resume, label }: { resume: any; label?: string }) {
  const { url } = useResumeUrl(resume)
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-ink">
          {resume.file_name}
          {label && <span className="ml-2 text-xs font-normal text-muted">({label})</span>}
        </p>
        <p className="text-xs text-muted">{formatFileSize(resume.size)} · Submitted {formatDate(resume.date_submitted)}</p>
      </div>
      {url && (
        <a href={url} target="_blank" rel="noreferrer" className="btn-secondary btn-sm shrink-0">
          <ExternalLink size={13} /> View
        </a>
      )}
    </div>
  )
}

export default function ResumeCard() {
  const { profile, actions } = useApp()
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const { resume } = profile
  const approved = resume?.approved_version
  const notice = NOTICES[resume?.status || 'none']

  const choose = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0]
    e.target.value = ''
    if (!picked) return
    const problem = await resumeFileError(picked)
    setError(problem || '')
    setFile(problem ? null : picked)
  }

  const submit = async () => {
    if (!file) return
    setSending(true)
    const res = await actions.submitResume(profile.student_id, file)
    setSending(false)
    if (!res.ok) return setError(res.error)
    setFile(null)
    toast('Resume submitted for review.', 'success')
  }

  const keepApproved = async () => {
    const res = await actions.cancelResumeUpdate(profile.student_id)
    if (!res.ok) return setError(res.error)
    setFile(null)
    setError('')
    toast('Your approved resume is back in use.', 'info')
  }

  return (
    <section aria-labelledby="resume-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 id="resume-heading" className="text-sm font-semibold text-ink">
              Resume
            </h3>
            {resume && <StatusBadge status={resume.status} kind="resume" />}
          </div>
          <p className={cn('mt-1 flex items-center gap-1.5 text-xs', notice.tone)}>
            <notice.icon size={13} className="shrink-0" />
            <span>{approved ? UPDATE_TEXT[resume.status] : (!profile.supervisor_id && notice.unsupervised) || notice.text}</span>
          </p>
          {resume?.status === RESUME_STATUS.REJECTED && resume.note && (
            <p className="mt-1 text-xs text-muted">Feedback: {resume.note}</p>
          )}
        </div>

        <input ref={input} type="file" accept="application/pdf,.pdf" onChange={choose} className="hidden" aria-label="Resume file" />
        <div className="flex flex-wrap items-center gap-2">
          {approved && !file && (
            <button type="button" onClick={keepApproved} className="btn-ghost btn-sm">
              <Undo2 size={13} /> Keep approved
            </button>
          )}
          <button
            type="button"
            onClick={() => input.current?.click()}
            className={cn(file || resume?.status === RESUME_STATUS.APPROVED ? 'btn-secondary' : 'btn-primary', 'btn-sm shrink-0')}
          >
            <Upload size={13} /> {file ? 'Change file' : resume ? 'Replace PDF' : 'Upload PDF'}
          </button>
        </div>
      </div>

      {file && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-2.5">
          <span className="truncate text-xs text-ink">
            {file.name} <span className="text-muted">({formatFileSize(file.size)})</span>
          </span>
          <button type="button" onClick={submit} disabled={sending} className="btn-cta btn-sm shrink-0">
            <Send size={13} /> {sending ? 'Sending...' : 'Submit for review'}
          </button>
        </div>
      )}

      {error && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{error}</p>}

      {resume && <div className="mt-2"><ResumeFile resume={resume} label={approved ? 'New version' : undefined} /></div>}
      {approved && <ResumeFile resume={approved} label="Approved version" />}
    </section>
  )
}
