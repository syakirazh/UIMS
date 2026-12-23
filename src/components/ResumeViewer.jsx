import { ExternalLink } from 'lucide-react'
import { useResumeUrl } from '../lib/useResumeUrl'

// File name, "open in new tab" link and the PDF itself
export function ResumePreview({ resume, studentName }) {
  const { url, missing } = useResumeUrl(resume)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="break-all text-sm font-medium text-ink">{resume.file_name}</p>
        {url && <a href={url} target="_blank" rel="noreferrer" className="btn-secondary btn-sm"><ExternalLink size={14} /> Open in new tab</a>}
      </div>
      {missing ? (
        <p role="alert" className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">This file is no longer saved in this browser. Ask the student to upload it again.</p>
      ) : url && (
        <iframe src={`${url}#navpanes=0&view=FitH`} title={`Resume of ${studentName}`} className="h-[40vh] w-full rounded-lg border border-line bg-slate-50" />
      )}
    </div>
  )
}
