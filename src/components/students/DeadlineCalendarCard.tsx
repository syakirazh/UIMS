'use client'

import { CalendarClock, CheckCircle2, AlertTriangle } from 'lucide-react'
import { formatDate } from '@shared/workflow'
import { useLanguage } from '@/lib/translations'

export interface DeadlineItem {
  id: string
  title: string
  dueDate: string
  category: 'application' | 'placement' | 'logbook' | 'evaluation'
}

interface DeadlineCalendarCardProps {
  deadlines: DeadlineItem[]
}

function daysUntil(dateIso: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(dateIso)
  target.setHours(0, 0, 0, 0)
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

export default function DeadlineCalendarCard({ deadlines }: DeadlineCalendarCardProps) {
  const { translate: t } = useLanguage()
  const sorted = [...deadlines].sort(
    (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime(),
  )

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface" aria-label={t('deadlines.title')}>
      <div className="flex items-center justify-between border-b border-line/80 px-4 py-2.5">
        <h3 className="text-sm font-semibold text-ink">{t('deadlines.title')}</h3>
        <CalendarClock size={14} className="text-muted" />
      </div>

      {sorted.length === 0 ? (
        <p className="px-4 py-6 text-center text-xs text-muted">{t('deadlines.empty')}</p>
      ) : (
        <ul className="divide-y divide-line/60">
          {sorted.map((item) => {
            const remaining = daysUntil(item.dueDate)
            const urgent = remaining >= 0 && remaining <= 7
            const overdue = remaining < 0
            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 px-4 py-2.5"
              >
                <div className="min-w-0 leading-[1.2]">
                  <p className="truncate text-xs font-medium text-ink">{item.title}</p>
                  <p className="text-[11px] tabular-nums text-muted">{formatDate(item.dueDate)}</p>
                </div>
                <span
                  className={`badge shrink-0 ${
                    overdue
                      ? 'bg-red-50 text-red-600'
                      : urgent
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {overdue ? (
                    <>
                      <AlertTriangle size={11} /> {t('deadlines.overdue')}
                    </>
                  ) : remaining === 0 ? (
                    t('deadlines.today')
                  ) : remaining <= 7 ? (
                    t('deadlines.left').replace('{n}', String(remaining))
                  ) : (
                    <>
                      <CheckCircle2 size={11} /> {t('deadlines.left').replace('{n}', String(remaining))}
                    </>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
