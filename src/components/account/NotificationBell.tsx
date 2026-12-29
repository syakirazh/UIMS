'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bell } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { cn } from '@/lib/helpers'
import { useEscape } from '@/lib/useEscape'

export default function NotificationBell() {
  const { queries, actions } = useApp()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  useEscape(open, () => setOpen(false))

  useEffect(() => {
    if (!open) return undefined
    const handleOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  const items = queries.myNotifications()
  const unread = items.filter((n: any) => !n.read)

  const visit = (n: any) => {
    actions.markNotificationsRead([n.notification_id])
    setOpen(false)
    router.push(n.link)
  }

  return (
    <div className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center" ref={wrapperRef}>
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        className="relative inline-flex h-8 w-8 items-center justify-center rounded-xl border border-transparent text-muted transition-colors duration-200 hover:border-line hover:bg-slate-100 hover:text-ink cursor-pointer"
        aria-label={unread.length ? `Notifications, ${unread.length} unread` : 'Notifications'}
        aria-expanded={open}
      >
        <Bell size={16} />
        {unread.length > 0 && (
          <span
            className="absolute right-0.5 top-0.5 inline-flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold leading-none text-white ring-2 ring-surface"
            aria-hidden="true"
          >
            {unread.length > 9 ? '9+' : unread.length}
          </span>
        )}
      </button>

      <div
        className={cn(
          'fixed inset-x-3 top-14 z-50 origin-top overflow-hidden rounded-xl border border-line bg-surface shadow-[var(--shadow-pop)] transition-all duration-200 ease-out sm:w-80 sm:left-auto sm:right-3 lg:bottom-16 lg:left-3 lg:right-auto lg:top-auto lg:origin-bottom-left',
          open
            ? 'pointer-events-auto scale-100 translate-y-0 opacity-100'
            : 'pointer-events-none scale-95 translate-y-1 opacity-0',
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <p className="text-sm font-semibold text-ink">Notifications</p>
          {unread.length > 0 && (
            <button
              type="button"
              onClick={() => actions.markNotificationsRead(unread.map((n: any) => n.notification_id))}
              className="text-xs font-medium text-brand-600 transition-colors hover:underline cursor-pointer"
            >
              Mark all read
            </button>
          )}
        </div>
        {items.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted">Nothing new yet. Updates will appear here.</p>
        ) : (
          <ul className="max-h-72 divide-y divide-line overflow-y-auto">
            {items.map((n: any) => (
              <li key={n.notification_id}>
                <button
                  type="button"
                  onClick={() => visit(n)}
                  className={cn(
                    'flex w-full items-start gap-3 px-4 py-3 text-left text-sm transition-colors duration-150 hover:bg-slate-50 cursor-pointer',
                    !n.read && 'bg-brand-50/60',
                  )}
                >
                  <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-gold-500')} />
                  <span className={n.read ? 'text-muted' : 'font-medium text-ink'}>
                    {n.text}
                    {!n.read && <span className="sr-only"> (unread)</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
