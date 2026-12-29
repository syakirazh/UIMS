'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Laptop, LogOut, Monitor, Moon, RefreshCw, ShieldCheck, Smartphone, Sun } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useTheme } from '@/lib/theme'
import { useLanguage } from '@/lib/translations'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToast } from '@/components/ui/Toast'
import { USE_SERVER } from '@/lib/runtimeMode'
import { getSessions, revokeOtherSessions, revokeSession, type SessionDevice } from '@/lib/api'
import { ROLES } from '../../shared/constants'
import LanguageToggle from '@/components/theme/LanguageToggle'
import PasswordCard from '@/components/account/PasswordCard'
import PdpaNoticeCard from '@/components/account/PdpaNoticeCard'
import IntakeSessionsCard from '@/components/account/IntakeSessionsCard'
import ConfirmModal from '@/components/ui/ConfirmModal'
import FilterTabs from '@/components/ui/FilterTabs'

function parseDevice(userAgent: string): { label: string; os: string; mobile: boolean } {
  const ua = userAgent || ''
  const mobile = /Mobile|Android|iPhone|iPad|iPod/i.test(ua)

  let browser = 'Browser'
  if (/Edg\//i.test(ua)) browser = 'Edge'
  else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera'
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome'
  else if (/Firefox\//i.test(ua)) browser = 'Firefox'
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari'

  let os = 'Unknown OS'
  if (/Windows NT/i.test(ua)) os = 'Windows'
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS'
  else if (/Android/i.test(ua)) os = 'Android'
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS'
  else if (/Linux/i.test(ua)) os = 'Linux'

  return { label: `${browser} on ${os}`, os, mobile }
}

function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  if (!Number.isFinite(diffMs) || diffMs < 60_000) return 'Active now'
  const mins = Math.floor(diffMs / 60_000)
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

export default function Settings() {
  usePageTitle('Settings')
  const { currentUser, profile, role, actions } = useApp()
  const { choice, dark, setTheme } = useTheme()
  const { translate } = useLanguage()
  const toast = useToast()
  const router = useRouter()

  const [sessions, setSessions] = useState<SessionDevice[]>([])
  const [loadingSessions, setLoadingSessions] = useState(USE_SERVER)
  const [sessionError, setSessionError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmState, setConfirmState] = useState<any>(null)
  const [tab, setTab] = useState<'general' | 'security'>('general')

  const loadSessions = useCallback(async () => {
    if (!USE_SERVER) {
      setSessions([
        {
          id: 'demo-current',
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
          clientIp: 'Local demo',
          createdAt: new Date().toISOString(),
          lastActiveAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
          current: true,
        },
      ])
      setLoadingSessions(false)
      return
    }
    setLoadingSessions(true)
    setSessionError('')
    const res = await getSessions()
    setLoadingSessions(false)
    if (!res.ok) {
      setSessionError(res.error || 'Could not load active devices.')
      return
    }
    setSessions(res.sessions)
  }, [])

  useEffect(() => {
    void loadSessions()
  }, [loadSessions])

  const handleRevoke = async (session: SessionDevice) => {
    if (!USE_SERVER) return
    setBusyId(session.id)
    const res = await revokeSession(session.id)
    setBusyId(null)
    if (!res.result?.ok) {
      toast(res.result?.error || 'Could not sign out that device.', 'error')
      return
    }
    if (res.result.revokedCurrent) {
      router.push('/login')
      return
    }
    setSessions((prev) => prev.filter((item) => item.id !== session.id))
    toast('Device signed out.', 'success')
  }

  const handleRevokeOthers = () => {
    setConfirmState({
      title: 'Sign out other devices?',
      message: 'Every other signed-in browser will be logged out. This device stays signed in.',
      label: 'Sign out others',
      danger: true,
      run: async () => {
        const res = await revokeOtherSessions()
        if (!res.result?.ok) {
          toast(res.result?.error || 'Could not sign out other devices.', 'error')
          return
        }
        setSessions((prev) => prev.filter((item) => item.current))
        toast('Other devices signed out.', 'success')
      },
    })
  }

  const acceptPdpa = async () => {
    const res = await actions.acceptPdpaNotice()
    if (res.ok) toast('Privacy notice acknowledged.', 'success')
    else toast(res.error || 'Could not save your acknowledgement.', 'error')
  }

  const otherCount = sessions.filter((s) => !s.current).length
  const isStudent = role === ROLES.STUDENT
  const vcStudent = USE_SERVER && isStudent && !currentUser?.is_demo

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3.5">
        <div>
          <h1 className="font-display text-lg font-bold tracking-tight text-ink sm:text-xl">{translate('settings.title')}</h1>
          <p className="mt-0.5 text-xs text-muted">{translate('settings.subtitle')}</p>
        </div>
        <FilterTabs
          value={tab}
          onChange={(v) => setTab(v as 'general' | 'security')}
          tabs={[
            { key: 'general', label: 'General' },
            { key: 'security', label: 'Security' },
          ]}
        />
      </div>

      {tab === 'general' && (
        <div className="space-y-4">
          <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="text-sm font-semibold text-ink">{translate('settings.appearance')}</h2>
        <div className="mt-3 divide-y divide-line/60">
          <div className="flex flex-wrap items-center justify-between gap-3 py-2.5">
            <div>
              <p className="text-xs font-medium text-ink">{translate('settings.theme')}</p>
              <p className="text-xs text-muted">{translate('settings.themeDesc')}</p>
            </div>
            <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5">
              {(['light', 'dark', 'system'] as const).map((option) => {
                const active = choice === option
                const label = option === 'light'
                  ? translate('settings.themeLight')
                  : option === 'dark'
                    ? translate('settings.themeDark')
                    : translate('settings.themeSystem')
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setTheme(option)}
                    className={`inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-surface text-ink shadow-sm'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {option === 'light' && <Sun size={12} className={active ? 'text-gold-600' : ''} />}
                    {option === 'dark' && <Moon size={12} className={active ? 'text-gold-500' : ''} />}
                    {label}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 py-2.5">
            <div>
              <p className="text-xs font-medium text-ink">{translate('settings.language')}</p>
              <p className="text-xs text-muted">{translate('settings.languageDesc')}</p>
            </div>
            <LanguageToggle />
          </div>
        </div>
      </section>

      {role === ROLES.ADMIN && <IntakeSessionsCard />}
        </div>
      )}

      {tab === 'security' && (
        <div className="space-y-4">
          <section className="rounded-xl border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">{translate('settings.devices')}</h2>
            <p className="mt-0.5 text-xs text-muted">
              {translate('settings.devicesDesc')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {USE_SERVER && (
              <button
                type="button"
                onClick={loadSessions}
                disabled={loadingSessions}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs font-medium text-muted transition-colors hover:border-gold-500/60 hover:text-ink cursor-pointer"
                aria-label="Refresh active devices"
              >
                <RefreshCw size={12} className={loadingSessions ? 'animate-spin' : ''} />
                {translate('action.refresh')}
              </button>
            )}
            {USE_SERVER && otherCount > 0 && (
              <button
                type="button"
                onClick={handleRevokeOthers}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-100 cursor-pointer"
              >
                <LogOut size={12} />
                {translate('settings.signOutOthers')} ({otherCount})
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 divide-y divide-line/60">
          {loadingSessions && sessions.length === 0 ? (
            <p className="py-4 text-xs text-muted">Loading signed-in devices...</p>
          ) : sessionError ? (
            <p className="py-4 text-xs text-red-600">{sessionError}</p>
          ) : sessions.length === 0 ? (
            <p className="py-4 text-xs text-muted">No active sessions found.</p>
          ) : (
            sessions.map((session) => {
              const info = parseDevice(session.userAgent)
              const Icon = info.mobile ? Smartphone : info.os === 'macOS' ? Laptop : Monitor
              return (
                <div key={session.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-canvas text-muted">
                      <Icon size={16} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-xs font-semibold text-ink">{info.label}</p>
                        {session.current && (
                          <span className="inline-flex items-center rounded-md border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                            {translate('settings.thisDevice')}
                          </span>
                        )}
                      </div>
                      <p className="flex items-center gap-1.5 text-[11px] leading-tight tabular-nums text-muted">
                        <span>{relativeTime(session.lastActiveAt)}</span>
                        {session.clientIp && <span>{session.clientIp}</span>}
                      </p>
                    </div>
                  </div>

                  {USE_SERVER && !session.current && (
                    <button
                      type="button"
                      disabled={busyId === session.id}
                      onClick={() => handleRevoke(session)}
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-medium text-muted transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <LogOut size={12} />
                      {busyId === session.id ? 'Removing...' : 'Sign out'}
                    </button>
                  )}
                </div>
              )
            })
          )}
        </div>
      </section>

      {vcStudent ? (
        <section className="rounded-xl border border-line bg-surface p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-gold-600" />
            <div>
              <h2 className="text-sm font-semibold text-ink">{translate('settings.securityTitle')}</h2>
              <p className="mt-0.5 text-xs text-muted">
                {translate('settings.securityVc')}
              </p>
            </div>
          </div>
        </section>
      ) : (
        <PasswordCard />
      )}

      {isStudent && (
        <div className="rounded-xl border border-line bg-surface p-4">
          <PdpaNoticeCard consentTimestamp={profile?.pdpa_consent_at} onAccept={acceptPdpa} />
        </div>
      )}
        </div>
      )}

      <ConfirmModal confirm={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  )
}
