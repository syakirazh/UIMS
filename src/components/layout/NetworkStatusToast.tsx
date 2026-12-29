'use client'

import { useEffect, useState } from 'react'
import { RefreshCw, Wifi, WifiOff } from 'lucide-react'
import { cn } from '@/lib/helpers'

export default function NetworkStatusToast() {
  const [status, setStatus] = useState<'online' | 'offline' | 'reconnected'>('online')

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    if (!navigator.onLine) setStatus('offline')

    let timer: ReturnType<typeof setTimeout> | undefined
    const onOffline = () => {
      if (timer) clearTimeout(timer)
      setStatus('offline')
    }
    const onOnline = () => {
      setStatus('reconnected')
      timer = setTimeout(() => setStatus('online'), 2500)
    }

    window.addEventListener('offline', onOffline)
    window.addEventListener('online', onOnline)
    return () => {
      if (timer) clearTimeout(timer)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('online', onOnline)
    }
  }, [])

  const visible = status !== 'online'
  const isOffline = status === 'offline'

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'fixed bottom-4 left-1/2 z-50 w-[min(92vw,380px)] -translate-x-1/2 rounded-2xl border px-3.5 py-2.5 shadow-2xl backdrop-blur-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
        isOffline
          ? 'border-amber-500/30 bg-surface/95 text-ink'
          : 'border-emerald-500/30 bg-surface/95 text-ink',
        visible
          ? 'pointer-events-auto translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-4 opacity-0',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={cn(
              'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border',
              isOffline
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-500'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500',
            )}
          >
            {isOffline ? <WifiOff className="h-4 w-4" /> : <Wifi className="h-4 w-4" />}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ink">
              {isOffline ? 'No Internet Connection' : 'Back Online'}
            </p>
            <p className="truncate text-[11px] text-muted">
              {isOffline ? 'Reconnect to save or load changes.' : 'Your connection is restored.'}
            </p>
          </div>
        </div>
        {isOffline && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-line px-2.5 text-[11px] font-semibold text-ink transition-colors hover:bg-slate-100 cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        )}
      </div>
    </div>
  )
}
