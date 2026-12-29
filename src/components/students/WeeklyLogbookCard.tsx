'use client'

import { useState } from 'react'
import { BookOpen, CheckCircle2, Clock, AlertCircle } from 'lucide-react'

export interface WeeklyLogbookEntry {
  logbookId: string
  weekNumber: number
  hoursLogged: number
  summary: string
  status: 'draft' | 'submitted' | 'approved' | 'needs_revision'
  supervisorNote?: string
}

interface WeeklyLogbookCardProps {
  entries: WeeklyLogbookEntry[]
  onSubmitEntry?: (entry: Omit<WeeklyLogbookEntry, 'logbookId' | 'status'>) => void
}

const STATUS_BADGE: Record<WeeklyLogbookEntry['status'], { label: string; className: string; icon: typeof Clock }> = {
  draft: { label: 'Draft', className: 'bg-slate-100 text-slate-700', icon: Clock },
  submitted: { label: 'Pending review', className: 'bg-amber-100 text-amber-800', icon: Clock },
  approved: { label: 'Approved', className: 'bg-emerald-100 text-emerald-800', icon: CheckCircle2 },
  needs_revision: { label: 'Needs revision', className: 'bg-red-100 text-red-700', icon: AlertCircle },
}

export default function WeeklyLogbookCard({ entries, onSubmitEntry }: WeeklyLogbookCardProps) {
  const [weekNumber, setWeekNumber] = useState(entries.length + 1)
  const [hoursLogged, setHoursLogged] = useState(40)
  const [summary, setSummary] = useState('')

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!onSubmitEntry || summary.trim().length < 10) return
    onSubmitEntry({ weekNumber, hoursLogged, summary: summary.trim() })
    setSummary('')
    setWeekNumber((prev) => prev + 1)
  }

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex shrink-0 items-center justify-between border-b border-line/80 px-4 py-2.5">
        <div className="leading-[1.2]">
          <h3 className="text-sm font-semibold text-ink">Weekly logbook</h3>
          <p className="text-[11px] text-muted">Document weekly progress for supervisor approval.</p>
        </div>
        <BookOpen size={14} className="shrink-0 text-muted" />
      </div>

      {onSubmitEntry && (
        <form onSubmit={handleSubmit} className="shrink-0 space-y-2.5 border-b border-line/60 px-4 py-3">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="logbook-week">Week number</label>
              <input
                id="logbook-week"
                type="number"
                min={1}
                max={24}
                className="input"
                value={weekNumber}
                onChange={(e) => setWeekNumber(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="label" htmlFor="logbook-hours">Hours logged</label>
              <input
                id="logbook-hours"
                type="number"
                min={0}
                max={60}
                step={0.5}
                className="input"
                value={hoursLogged}
                onChange={(e) => setHoursLogged(Number(e.target.value))}
              />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="logbook-summary">Tasks & key learnings</label>
            <textarea
              id="logbook-summary"
              rows={2}
              className="input min-h-[64px]"
              placeholder="Summarize what you worked on and learned this week..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" className="btn-primary btn-sm h-8 px-3 text-xs" disabled={summary.trim().length < 10}>
              Submit week {weekNumber} logbook
            </button>
          </div>
        </form>
      )}

      {entries.length === 0 ? (
        <p className="px-4 py-5 text-center text-xs text-muted">No weekly logbook entries submitted yet.</p>
      ) : (
        <ul className="max-h-[280px] divide-y divide-line/60 overflow-y-auto">
          {entries.map((entry) => {
            const meta = STATUS_BADGE[entry.status]
            const Icon = meta.icon
            return (
              <li key={entry.logbookId} className="px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-ink">
                    Week {entry.weekNumber} <span className="ml-1.5 font-normal tabular-nums text-muted">{entry.hoursLogged} hrs</span>
                  </p>
                  <span className={`badge ${meta.className}`}>
                    <Icon size={11} /> {meta.label}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted">{entry.summary}</p>
                {entry.supervisorNote && (
                  <p className="mt-1.5 border-l-2 border-line pl-2.5 text-[11px] text-ink">
                    <span className="font-semibold">Supervisor:</span> {entry.supervisorNote}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
