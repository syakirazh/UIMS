import { useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Clock, ExternalLink, FileText, Send, Undo2, Upload } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { RESUME_STATUS } from '../../shared/constants'
import { formatDate, formatFileSize, resumeFileError } from '../lib/helpers'
import { useResumeUrl } from '../lib/useResumeUrl'
import { StatusBadge } from './ui'
import { useToast } from './Toast'

const NOTICES = {
  none: { icon: AlertCircle, tone: 'border-amber-200 bg-amber-50 text-amber-900', text: 'Upload your resume before you start applying. An administrator will check it first.' },
  [RESUME_STATUS.SUBMITTED]: { icon: Clock, tone: 'border-brand-200 bg-brand-50 text-brand-800', text: 'An administrator is checking your resume. You can start applying once it is approved.' },
  [RESUME_STATUS.APPROVED]: { icon: CheckCircle2, tone: 'border-emerald-200 bg-emerald-50 text-emerald-800', text: 'Your resume is approved. You can apply to companies.', unsupervised: 'Your resume is approved. You can apply to companies once you have an academic supervisor.' },
  [RESUME_STATUS.REJECTED]: { icon: AlertCircle, tone: 'border-red-200 bg-red-50 text-red-800', text: 'Your resume needs changes. Upload a new one to continue.' },
}

// While a replacement for an approved resume is being checked
const UPDATE_TEXT = {
  [RESUME_STATUS.SUBMITTED]: 'An administrator is checking your new resume. Until then, your approved one still counts and you can keep applying.',
  [RESUME_STATUS.REJECTED]: 'Your new resume needs changes. Your approved one still counts, so you can keep applying.',
}

function ResumeFile({ resume, label }) {
  const { url } = useResumeUrl(resume)
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3">
      <div className="min-w-0">
        {label && <p className="text-xs font-medium text-muted">{label}</p>}
        <p className="break-all text-sm font-medium text-ink">{resume.file_name}</p>
        <p className="text-xs text-muted">{formatFileSize(resume.size)} · Submitted {formatDate(resume.date_submitted)}</p>
      </div>
      {url && <a href={url} target="_blank" rel="noreferrer" className="btn-secondary btn-sm"><ExternalLink size={14} /> View</a>}
    </div>
  )
}

// The student's resume on My Profile: its review status, and uploading a new PDF
export default function ResumeCard() {
  const { profile, actions } = useApp()
  const toast = useToast()
  const input = useRef(null)
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const { resume } = profile
  const approved = resume?.approved_version // set only while an update is in progress
  const notice = NOTICES[resume?.status || 'none']

  const choose = async (e) => {
    const picked = e.target.files[0]
    e.target.value = '' // lets the same file be picked again after a mistake
    if (!picked) return
    const problem = await resumeFileError(picked)
    setError(problem || '')
    setFile(problem ? null : picked)
  }

  const submit = async () => {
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
    <section className="card p-6" aria-labelledby="resume-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="resume-heading" className="flex items-center gap-2 font-semibold text-ink"><FileText size={18} className="text-brand-600" /> Resume</h3>
        {resume && <StatusBadge status={resume.status} kind="resume" />}
      </div>

      <div className={`mt-3 flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-sm ${notice.tone}`}>
        <notice.icon size={18} className="mt-0.5 shrink-0" />
        <div>
          <p>{approved ? UPDATE_TEXT[resume.status] : (!profile.supervisor_id && notice.unsupervised) || notice.text}</p>
          {resume?.status === RESUME_STATUS.REJECTED && <p className="mt-1"><span className="font-semibold">Feedback:</span> {resume.note}</p>}
        </div>
      </div>

      {resume && <ResumeFile resume={resume} label={approved && 'New version'} />}
      {approved && <ResumeFile resume={approved} label="Approved version" />}

      <div className="mt-4">
        <input ref={input} type="file" accept="application/pdf,.pdf" onChange={choose} className="hidden" aria-label="Resume file" />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => input.current.click()} className={file || resume?.status === RESUME_STATUS.APPROVED ? 'btn-secondary' : 'btn-primary'}>
            <Upload size={16} /> {file ? 'Choose another' : resume ? 'Upload a new resume' : 'Choose resume'}
          </button>
          {approved && !file && (
            <button type="button" onClick={keepApproved} className="btn-ghost"><Undo2 size={16} /> Keep my approved resume</button>
          )}
          {file && (
            <>
              <button type="button" onClick={submit} disabled={sending} className="btn-cta"><Send size={16} /> Submit for review</button>
              <span className="break-all text-sm text-slate-600">{file.name} ({formatFileSize(file.size)})</span>
            </>
          )}
        </div>
        {error ? <p role="alert" className="mt-2 text-sm font-medium text-red-600">{error}</p>
          : <p className="mt-2 text-xs text-muted">PDF only, under 1 MB.{resume?.status === RESUME_STATUS.APPROVED && ' A new version goes back for approval.'}</p>}
      </div>
    </section>
  )
}
