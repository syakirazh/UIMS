import { Award, Hash, Mail, Phone } from 'lucide-react'
import { approvedResume } from '../lib/helpers'
import { InfoRow, SkillTag, StatusBadge } from './ui'
import { Modal } from './Modal'
import { ResumePreview } from './ResumeViewer'

// What a supervisor needs to know about a student: contact details, skills, bio and resume.
// `student` is an enriched student or null. Shows the approved resume if there is one, otherwise the latest upload.
export default function StudentModal({ student, onClose }) {
  const resume = student && (approvedResume(student.resume) || student.resume)
  return (
    <Modal
      open={!!student}
      onClose={onClose}
      title={student?.user?.name}
      description={student?.course}
      size="xl"
      footer={<button type="button" onClick={onClose} className="btn-secondary">Close</button>}
    >
      {student && (
        <div className="space-y-6">
          <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
            <InfoRow icon={Hash} label="Matrix number" value={student.matrix_no} />
            <InfoRow icon={Award} label="CGPA" value={student.cgpa ?? '—'} />
            <InfoRow icon={Phone} label="Phone" value={student.phone ? <a href={`tel:${student.phone}`} className="text-brand-700 hover:underline">{student.phone}</a> : '—'} />
            <InfoRow icon={Mail} label="Email" value={<a href={`mailto:${student.user?.email}`} className="break-all text-brand-700 hover:underline">{student.user?.email}</a>} />
          </div>
          <section>
            <h3 className="font-semibold text-ink">About</h3>
            <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{student.bio || 'No bio added yet.'}</p>
          </section>
          <section>
            <h3 className="font-semibold text-ink">Skills</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {student.skills?.length ? student.skills.map((s) => <SkillTag key={s}>{s}</SkillTag>) : <span className="text-sm text-muted">No skills listed.</span>}
            </div>
          </section>
          <section>
            <div className="mb-2 flex items-center gap-2">
              <h3 className="font-semibold text-ink">Resume</h3>
              {resume && <StatusBadge status={resume.status} kind="resume" />}
            </div>
            {resume ? <ResumePreview resume={resume} studentName={student.user?.name} /> : <p className="text-sm text-muted">No resume submitted yet.</p>}
          </section>
        </div>
      )}
    </Modal>
  )
}
