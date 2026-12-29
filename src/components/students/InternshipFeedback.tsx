import { Award, ClipboardCheck, MessageSquareQuote, Pencil, Star } from 'lucide-react'
import { RatingStars } from '@/components/ui/Primitives'
import { savedOn } from '@/lib/helpers'

function Panel({ icon: Icon, title, onEdit, children }: {
  icon: typeof Award
  title: string
  onEdit?: () => void
  children: React.ReactNode
}) {
  return (
    <div className="rounded-xl border border-line p-4">
      <div className="flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-ink"><Icon size={16} className="text-brand-600" /> {title}</h4>
        {onEdit && <button type="button" onClick={onEdit} className="btn-ghost btn-sm" aria-label="Edit evaluation"><Pencil size={13} /> Edit</button>}
      </div>
      {children}
    </div>
  )
}

const Score = ({ icon: Icon, label, value }) => (
  <div className="flex items-center justify-between"><span className="inline-flex items-center gap-1.5 text-muted"><Icon size={14} /> {label}</span><RatingStars value={value} size={14} /></div>
)

// `onEditEvaluation` is only given to the supervisor who wrote it.
export default function InternshipFeedback({ intn, evaluationTitle, onEditEvaluation }: {
  intn: any
  evaluationTitle: string
  onEditEvaluation?: () => void
}) {
  const { comment, review } = intn
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Panel icon={ClipboardCheck} title={evaluationTitle} onEdit={comment && onEditEvaluation}>
        {comment ? (
          <div className="mt-3 space-y-2 text-sm">
            <Score icon={Award} label="Company performance" value={comment.company_performance_rating} />
            <Score icon={Star} label="Professional score" value={comment.professional_score} />
            <p className="rounded bg-slate-50 px-3 py-2 text-slate-600">“{comment.suitability_note}”</p>
            <p className="text-xs text-muted">{savedOn(comment)}</p>
          </div>
        ) : <p className="mt-2 text-sm text-muted">Not evaluated yet.</p>}
      </Panel>
      <Panel icon={MessageSquareQuote} title="Student's review">
        {review ? (
          <div className="mt-3 space-y-2">
            <RatingStars value={review.rating} size={16} />
            <p className="rounded bg-slate-50 px-3 py-2 text-sm text-slate-600">“{review.comment}”</p>
            <p className="text-xs text-muted">{savedOn(review)}</p>
          </div>
        ) : <p className="mt-2 text-sm text-muted">No review submitted yet.</p>}
      </Panel>
    </div>
  )
}
