'use client'

import { ExternalLink, FileText } from 'lucide-react'
import { approvedResume, formatFileSize } from '@/lib/helpers'
import { useResumeUrl } from '@/lib/useResumeUrl'
import { SkillTag, StatusBadge } from '@/components/ui/Primitives'
import { Modal } from '@/components/ui/Modal'

function ResumeRow({ resume }: { resume: any }) {
  const { url } = useResumeUrl(resume)
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas/50 px-3 py-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <FileText size={16} className="shrink-0 text-muted" />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-xs font-medium text-ink">{resume.file_name}</p>
          <p className="mt-0.5 text-[10px] tabular-nums text-muted">{formatFileSize(resume.size)}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <StatusBadge status={resume.status} kind="resume" />
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary btn-sm h-7 px-2.5 text-xs"
          >
            <ExternalLink size={12} /> Open
          </a>
        )}
      </div>
    </div>
  )
}

export default function StudentModal({ student, onClose }: { student: any; onClose: () => void }) {
  const resume = student && (approvedResume(student.resume) || student.resume)

  return (
    <Modal
      open={!!student}
      onClose={onClose}
      title={student?.user?.name}
      description={student?.course}
      size="md"
      footer={
        <button type="button" onClick={onClose} className="btn-secondary btn-sm h-8 px-3 text-xs">
          Close
        </button>
      }
    >
      {student && (
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-xl border border-line bg-canvas/50 px-3.5 py-3 text-xs">
            <div>
              <dt className="text-[11px] text-muted">Matrix number</dt>
              <dd className="mt-0.5 font-medium tabular-nums text-ink">{student.matrix_no}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-muted">CGPA</dt>
              <dd className="mt-0.5 font-medium tabular-nums text-ink">{student.cgpa ?? '-'}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-muted">Phone</dt>
              <dd className="mt-0.5 font-medium tabular-nums text-ink">
                {student.phone ? <a href={`tel:${student.phone}`} className="text-brand-600 hover:underline">{student.phone}</a> : '-'}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[11px] text-muted">Email</dt>
              <dd className="mt-0.5 truncate font-medium text-ink">
                <a href={`mailto:${student.user?.email}`} className="text-brand-600 hover:underline">{student.user?.email}</a>
              </dd>
            </div>
          </dl>

          <section className="space-y-1">
            <h3 className="text-xs font-semibold text-ink">About</h3>
            <p className="whitespace-pre-line text-xs leading-relaxed text-slate-600">
              {student.bio || 'No bio added yet.'}
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-semibold text-ink">Skills</h3>
            <div className="flex flex-wrap gap-1.5">
              {student.skills?.length
                ? student.skills.map((s: string) => <SkillTag key={s}>{s}</SkillTag>)
                : <span className="text-xs text-muted">No skills listed.</span>}
            </div>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-semibold text-ink">Resume</h3>
            {resume
              ? <ResumeRow resume={resume} />
              : <p className="text-xs text-muted">No resume submitted yet.</p>}
          </section>
        </div>
      )}
    </Modal>
  )
}
