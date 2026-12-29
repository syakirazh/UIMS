'use client'

import { useEffect, useRef, useState } from 'react'
import { Calendar, Check, ChevronDown } from 'lucide-react'
import { getIntakeSessions, type IntakeSession } from '@/lib/api'
import { USE_SERVER } from '@/lib/runtimeMode'

export const FALLBACK_SESSIONS: IntakeSession[] = [
  { session_id: 'li-2026-2027-s1', label: '2026/2027 Sem 1', start_date: '2026-03-01', end_date: '2026-08-31', is_active: true },
  { session_id: 'li-2025-2026-s2', label: '2025/2026 Sem 2', start_date: '2025-09-01', end_date: '2026-02-28', is_active: false },
]

export function recordInSession(record: { session_id?: string | null; start_date?: string | null; date_applied?: string | null }, session: IntakeSession | null): boolean {
  if (!session) return true
  if (record.session_id) return record.session_id === session.session_id
  const d = String(record.start_date || record.date_applied || '').slice(0, 10)
  if (!d) return false
  return d >= session.start_date && d <= session.end_date
}

interface SessionFilterProps {
  value: string
  onChange: (sessionId: string, session: IntakeSession | null) => void
  className?: string
}

export default function SessionFilter({ value, onChange, className = '' }: SessionFilterProps) {
  const [sessions, setSessions] = useState<IntakeSession[]>(FALLBACK_SESSIONS)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!USE_SERVER) return
    let mounted = true
    getIntakeSessions().then((res) => {
      if (mounted && res.ok && res.sessions.length > 0) {
        setSessions(res.sessions)
      }
    })
    return () => { mounted = false }
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  const selected = sessions.find((s) => s.session_id === value) || null

  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        style={{
          backgroundColor: 'var(--input-bg)',
          borderColor: open ? 'var(--color-gold-500)' : 'var(--input-border)',
        }}
        className={`flex h-8 w-full min-w-[168px] items-center justify-between gap-2 rounded-lg border px-2.5 text-left text-xs transition-all duration-200 cursor-pointer ${
          open ? 'shadow-[0_0_0_1px_var(--color-gold-500)]' : 'hover:border-[var(--input-border-hover)]'
        }`}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <Calendar size={13} className="shrink-0 text-muted" />
          <span className={`truncate ${selected ? 'font-medium text-ink' : 'text-slate-400'}`}>
            {selected ? selected.label : 'All sessions'}
          </span>
        </span>
        <ChevronDown
          size={13}
          className={`shrink-0 text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <ul
        role="listbox"
        aria-label="Filter by LI session"
        className={`absolute left-0 right-0 top-full z-30 mt-1.5 min-w-[200px] origin-top overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-[var(--shadow-pop)] transition-all duration-200 ease-out ${
          open
            ? 'pointer-events-auto scale-100 translate-y-0 opacity-100'
            : 'pointer-events-none scale-95 -translate-y-1 opacity-0'
        }`}
      >
        <li>
          <button
            type="button"
            role="option"
            aria-selected={!value}
            onClick={() => { onChange('', null); setOpen(false) }}
            className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
              !value ? 'bg-brand-50 font-medium text-ink' : 'text-ink hover:bg-slate-50'
            }`}
          >
            <span>All sessions</span>
            {!value && <Check size={13} className="shrink-0 text-gold-600" />}
          </button>
        </li>
        {sessions.map((session) => {
          const isSelected = value === session.session_id
          return (
            <li key={session.session_id}>
              <button
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => { onChange(session.session_id, session); setOpen(false) }}
                className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                  isSelected ? 'bg-brand-50 font-medium text-ink' : 'text-ink hover:bg-slate-50'
                }`}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      session.is_active ? 'bg-emerald-500' : 'bg-slate-300'
                    }`}
                  />
                  <span className="truncate">{session.label}</span>
                </span>
                {isSelected && <Check size={13} className="shrink-0 text-gold-600" />}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
