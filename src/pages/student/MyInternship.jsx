import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Briefcase, CalendarDays, UserCheck, Building2, MapPin, Star, MessageSquareQuote,
  Award, ShieldCheck, Search, PenLine, Pencil,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, StatusBadge, EmptyState, RatingStars, CompanyMark } from '../../components/ui'
import { Modal } from '../../components/Modal'
import BusyButton from '../../components/BusyButton'
import { TextArea } from '../../components/Form'
import { useToast } from '../../components/Toast'
import { formatDateRange, isCancelled, savedOn } from '../../lib/helpers'
import { INTERNSHIP_STATUS } from '../../../shared/constants'

function ScorePill({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-line px-3.5 py-2.5">
      <span className="inline-flex items-center gap-2 text-sm text-muted"><Icon size={16} className="text-slate-400" /> {label}</span>
      <RatingStars value={value} size={15} />
    </div>
  )
}

function InternshipPanel({ intn, onReview }) {
  const cancelled = isCancelled(intn)
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-line bg-slate-50/60 px-5 py-3">
        <h2 className="font-semibold text-ink">{cancelled ? 'Cancelled placement' : intn.status === INTERNSHIP_STATUS.COMPLETED ? 'Past internship' : 'Current internship'}</h2>
        <StatusBadge status={intn.status} kind="internship" />
      </div>
      <div className="p-5">
        <div className="flex items-start gap-4">
          <CompanyMark name={intn.company?.company_name} size={56} />
          <div className="min-w-0 flex-1">
            <h3 className="text-xl font-semibold text-ink">{intn.company?.company_name}</h3>
            <p className="text-muted">Internship · {intn.company?.field_of_work}</p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-2 text-sm text-muted"><MapPin size={16} className="text-slate-400" /> {intn.company?.address || 'No location given'}</div>
          <div className="flex items-center gap-2 text-sm text-muted"><CalendarDays size={16} className="text-slate-400" /> {formatDateRange(intn.start_date, intn.end_date)}</div>
          <div className="flex items-center gap-2 text-sm text-muted"><UserCheck size={16} className="text-slate-400" /> Supervisor: <span className="font-medium text-ink">{intn.supervisorUser?.name}</span></div>
          <div className="flex items-center gap-2 text-sm text-muted"><Building2 size={16} className="text-slate-400" /> {intn.company?.field_of_work}</div>
        </div>

        {cancelled && (
          <p className="mt-5 rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600"><span className="font-medium text-ink">Reason:</span> {intn.end_reason}</p>
        )}

        {/* Supervisor feedback */}
        {(!cancelled || intn.comment) && <div className="mt-6 rounded-xl border border-line p-4">
          <h4 className="flex items-center gap-2 font-semibold text-ink"><ShieldCheck size={18} className="text-brand-600" /> Supervisor evaluation</h4>
          {intn.comment ? (
            <div className="mt-3 space-y-2.5">
              <ScorePill icon={Award} label="Company performance" value={intn.comment.company_performance_rating} />
              <ScorePill icon={Star} label="Professional score" value={intn.comment.professional_score} />
              <p className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600">“{intn.comment.suitability_note}”</p>
              <p className="text-xs text-muted">{savedOn(intn.comment)}</p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted">Your supervisor hasn't recorded an evaluation yet.</p>
          )}
        </div>}

        {/* Student review */}
        {!cancelled && <div className="mt-4 rounded-xl border border-line p-4">
          <div className="flex items-center justify-between">
            <h4 className="flex items-center gap-2 font-semibold text-ink"><MessageSquareQuote size={18} className="text-brand-600" /> Your review</h4>
            {intn.status === INTERNSHIP_STATUS.COMPLETED && (intn.review
              ? <button onClick={() => onReview(intn)} className="btn-ghost btn-sm" aria-label="Edit review"><Pencil size={13} /> Edit</button>
              : <button onClick={() => onReview(intn)} className="btn-cta btn-sm"><PenLine size={14} /> Write a review</button>
            )}
          </div>
          {intn.review ? (
            <div className="mt-3">
              <RatingStars value={intn.review.rating} size={18} />
              <p className="mt-2 rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600">“{intn.review.comment}”</p>
              <p className="mt-1 text-xs text-muted">{savedOn(intn.review)}</p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted">
              {intn.status === INTERNSHIP_STATUS.COMPLETED
                ? 'Share your experience to help future students choose this company.'
                : 'You can review this company once your internship is completed.'}
            </p>
          )}
        </div>}
      </div>
    </div>
  )
}

export default function MyInternship() {
  const { profile, queries, actions } = useApp()
  const toast = useToast()
  const internships = queries
    .internshipsByStudent(profile.student_id)
    .sort((a, b) => new Date(b.start_date) - new Date(a.start_date))

  const [target, setTarget] = useState(null)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')

  // Starts from the saved review when there is one to correct
  const openReview = (intn) => { setTarget(intn); setRating(intn.review?.rating || 0); setComment(intn.review?.comment || ''); setError('') }

  const submit = async () => {
    if (rating === 0) return setError('Please select a star rating.')
    if (comment.trim().length < 10) return setError('Please write a few words about your experience.')
    const res = await actions.saveReview(target.internship_id, rating, comment.trim())
    if (!res.ok) return setError(res.error)
    toast(target.review ? 'Review updated.' : 'Thanks! Your review has been submitted.', 'success')
    setTarget(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader title="My internship" subtitle="Your placement details, supervisor evaluation, and your review." icon={Briefcase} />

      {internships.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No internship yet"
          message="Apply to companies and, once your supervisor assigns you, your placement will appear here."
          action={<Link to="/app/browse" className="btn-primary"><Search size={16} /> Browse companies</Link>}
        />
      ) : (
        <div className="space-y-6">
          {internships.map((i) => <InternshipPanel key={i.internship_id} intn={i} onReview={openReview} />)}
        </div>
      )}

      <Modal
        open={!!target}
        onClose={() => setTarget(null)}
        title={target?.review ? 'Edit your review' : 'Review your internship'}
        description={target ? target.company?.company_name : ''}
        footer={
          <>
            <button onClick={() => setTarget(null)} className="btn-secondary">Cancel</button>
            <BusyButton onClick={submit} className="btn-cta">{target?.review ? 'Save changes' : 'Submit review'}</BusyButton>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="label">How was your overall experience?</p>
            <RatingStars label="Overall experience" value={rating} size={32} onChange={(v) => { setRating(v); setError('') }} />
          </div>
          <TextArea
            label="Your review"
            value={comment}
            onChange={(e) => { setComment(e.target.value); setError('') }}
            error={error}
            rows={5}
            hint="Other students see this without your name. Your supervisor and administrators can see who wrote it."
            placeholder="What did you learn? How was the mentorship and culture?"
          />
        </div>
      </Modal>
    </div>
  )
}
