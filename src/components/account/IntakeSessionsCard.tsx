'use client'

import { useEffect, useState } from 'react'
import { Calendar, Check, Plus, X } from 'lucide-react'
import { activateIntakeSession, createIntakeSession, getIntakeSessions, type IntakeSession } from '@/lib/api'
import { USE_SERVER } from '@/lib/runtimeMode'
import { useToast } from '@/components/ui/Toast'
import { TextInput } from '@/components/ui/Form'
import { FALLBACK_SESSIONS } from '@/components/ui/SessionFilter'

export default function IntakeSessionsCard() {
  const toast = useToast()
  const [sessions, setSessions] = useState<IntakeSession[]>(FALLBACK_SESSIONS)
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ label: '', start_date: '', end_date: '', is_active: true })

  useEffect(() => {
    if (!USE_SERVER) return
    getIntakeSessions().then((res) => {
      if (res.ok && res.sessions.length > 0) setSessions(res.sessions)
    })
  }, [])

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!USE_SERVER) return
    setBusy(true)
    const res = await createIntakeSession(form)
    setBusy(false)
    if (!res.result?.ok) {
      toast(res.result?.error || 'Could not create intake session.', 'error')
      return
    }
    setSessions(res.sessions)
    setForm({ label: '', start_date: '', end_date: '', is_active: false })
    setAdding(false)
    toast('Intake session created.', 'success')
  }

  const activate = async (sessionId: string) => {
    if (!USE_SERVER) return
    const res = await activateIntakeSession(sessionId)
    if (!res.result?.ok) {
      toast(res.result?.error || 'Could not activate session.', 'error')
      return
    }
    setSessions(res.sessions)
    toast('Active LI session updated.', 'success')
  }

  return (
    <section className="rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Calendar size={15} className="text-muted" /> LI intake sessions
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Separate past cohorts from the active industrial training session.
          </p>
        </div>
        {USE_SERVER && (
          !adding ? (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted transition-colors hover:bg-slate-100 hover:text-ink cursor-pointer"
            >
              <Plus size={13} /> New session
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted transition-colors hover:bg-slate-100 hover:text-ink cursor-pointer"
              >
                <X size={12} /> Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void submit()}
                className="btn-primary h-7 px-2.5 text-xs"
              >
                <Check size={12} /> Save
              </button>
            </div>
          )
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateRows: adding ? '1fr' : '0fr',
          opacity: adding ? 1 : 0,
          marginTop: adding ? 12 : 0,
          transition: 'grid-template-rows 300ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease, margin-top 300ms ease',
        }}
      >
        <div className="overflow-hidden">
          <form onSubmit={submit} className="grid gap-3 p-1 sm:grid-cols-3">
            <TextInput
              label="Session label"
              name="session-label"
              placeholder="2026/2027 Sem 2"
              value={form.label}
              onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
              required
            />
            <TextInput
              label="Start date"
              name="session-start"
              type="date"
              value={form.start_date}
              onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
              required
            />
            <TextInput
              label="End date"
              name="session-end"
              type="date"
              value={form.end_date}
              onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
              required
            />
          </form>
        </div>
      </div>

      <div className="mt-3 divide-y divide-line/60">
        {sessions.map((session) => (
          <div key={session.session_id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    session.is_active ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                />
                <p className="truncate text-xs font-semibold text-ink">{session.label}</p>
                {session.is_active && (
                  <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                    Active
                  </span>
                )}
              </div>
              <p className="mt-0.5 pl-4 text-[11px] tabular-nums text-muted">
                {session.start_date} to {session.end_date}
              </p>
            </div>
            {USE_SERVER && !session.is_active && (
              <button
                type="button"
                onClick={() => void activate(session.session_id)}
                className="inline-flex h-7 items-center rounded-lg border border-line px-2.5 text-xs font-medium text-muted transition-colors hover:border-gold-500/60 hover:text-ink cursor-pointer"
              >
                Set active
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
