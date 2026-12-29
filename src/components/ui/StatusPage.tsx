'use client'

import Link from 'next/link'
import { AlertCircle, Home, RefreshCw, WifiOff } from 'lucide-react'

interface StatusPageProps {
  code?: '404' | '500' | 'offline'
  onRetry?: () => void
}

export default function StatusPage({ code = '404', onRetry }: StatusPageProps) {
  const isOffline = code === 'offline'
  const isServer = code === '500'

  const title = isOffline
    ? 'No Internet Connection'
    : isServer
      ? 'Something Went Wrong'
      : 'Page Not Found'

  const desc = isOffline
    ? 'Check your connection and try again.'
    : isServer
      ? 'An unexpected error occurred. Try reloading the page.'
      : 'This page does not exist or has been moved.'

  const badgeTone = isOffline
    ? 'bg-amber-50 border-amber-200 text-amber-800'
    : isServer
      ? 'bg-red-50 border-red-200 text-red-600'
      : 'bg-brand-50 border-brand-200 text-brand-600'

  return (
    <div className="flex min-h-[100svh] items-center justify-center bg-canvas p-4 text-ink transition-colors">
      <div className="w-full max-w-[300px] space-y-4 rounded-2xl border border-line bg-surface p-6 text-center shadow-[var(--shadow-card)]">
        <div className="flex justify-center">
          <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${badgeTone}`}>
            {isOffline ? (
              <WifiOff className="h-5 w-5" />
            ) : isServer ? (
              <AlertCircle className="h-5 w-5" />
            ) : (
              <span className="text-xs font-extrabold tabular-nums">404</span>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-lg font-semibold tracking-tight text-ink">{title}</h1>
          <p className="text-xs leading-relaxed text-muted">{desc}</p>
        </div>

        <div className="flex flex-col gap-2 pt-1">
          <Link
            href="/"
            className="btn-primary h-9 w-full justify-center px-4 text-xs font-semibold"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
          <button
            type="button"
            onClick={onRetry ?? (() => window.location.reload())}
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-line px-4 text-xs font-medium text-ink transition-colors hover:bg-slate-100 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    </div>
  )
}
