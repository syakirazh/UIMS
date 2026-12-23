import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { cn } from '../lib/helpers'
import { useEscape } from '../lib/useEscape'

export default function NotificationBell() {
  const { queries, actions } = useApp()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  useEscape(open, () => setOpen(false))

  const items = queries.myNotifications()
  const unread = items.filter((n) => !n.read)

  const visit = (n) => {
    actions.markNotificationsRead([n.notification_id])
    setOpen(false)
    navigate(n.link)
  }

  return (
    <div className="sm:relative">
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        className="relative rounded-lg p-2 text-muted transition-colors hover:bg-slate-100 hover:text-ink cursor-pointer"
        aria-label={unread.length ? `Notifications, ${unread.length} unread` : 'Notifications'}
        aria-expanded={open}
      >
        <Bell size={20} />
        {unread.length > 0 && (
          <span className="absolute right-0 top-0 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold text-white" aria-hidden="true">
            {unread.length > 9 ? '9+' : unread.length}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed left-0 top-0 z-10 h-screen w-screen" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-4 top-full z-20 mt-2 overflow-hidden rounded-xl border border-line bg-surface shadow-[var(--shadow-pop)] sm:left-auto sm:right-0 sm:w-80">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <p className="text-sm font-semibold text-ink">Notifications</p>
              {unread.length > 0 && (
                <button type="button" onClick={() => actions.markNotificationsRead(unread.map((n) => n.notification_id))} className="text-xs font-medium text-brand-600 hover:text-brand-700 cursor-pointer">
                  Mark all as read
                </button>
              )}
            </div>
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted">Nothing new yet. Updates will appear here.</p>
            ) : (
              <ul className="max-h-80 divide-y divide-line overflow-y-auto">
                {items.map((n) => (
                  <li key={n.notification_id}>
                    <button type="button" onClick={() => visit(n)} className={cn('flex w-full items-start gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-slate-50 cursor-pointer', !n.read && 'bg-brand-50/60')}>
                      <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-brand-600')} />
                      <span className={n.read ? 'text-slate-600' : 'font-medium text-ink'}>
                        {n.text}
                        {!n.read && <span className="sr-only"> (unread)</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  )
}
