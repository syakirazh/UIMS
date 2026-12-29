'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { BadgeCheck, ChevronUp, Repeat } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { cn, needsResume } from '@/lib/helpers'
import { useEscape } from '@/lib/useEscape'
import ResetDemoButton from '@/components/demo/ResetDemoButton'
import { useToast } from '@/components/ui/Toast'
import { Avatar } from '@/components/ui/Primitives'

// "Switch role" inside the sidebar (demo without a server, or demo accounts on server)
export default function DemoSwitcher({
  demo,
  onSwitch,
  compact = false,
}: {
  demo: any
  onSwitch?: () => void
  compact?: boolean
}) {
  const { data, currentUser } = useApp()
  const router = useRouter()
  const toast = useToast()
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

  const handleSwitch = async (acc: any) => {
    setOpen(false)
    onSwitch?.()
    const { ok, error, user } = await demo.switchTo(acc)
    if (!ok) return toast(error, 'error')
    const student = data.students.find((s: any) => s.user_id === user?.user_id)
    // Same landing page as logging in: students without a resume start on their profile
    router.push(student && needsResume(student) ? '/app/profile' : '/app')
  }

  return (
    <div className={cn('relative', !compact && 'w-full')} ref={wrapperRef}>
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        className={cn(
          'flex items-center rounded-lg border border-line bg-canvas text-xs font-medium text-ink transition-colors duration-200 hover:border-gold-500/60 hover:bg-slate-100/70 cursor-pointer',
          compact
            ? 'h-8 w-8 justify-center'
            : 'h-9 w-full justify-between px-2.5',
        )}
        aria-expanded={open}
        aria-label="Switch role"
        title="Switch role"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Repeat size={14} className="shrink-0 text-gold-600" />
          {!compact && <span className="truncate">Switch role</span>}
        </span>
        {!compact && (
          <ChevronUp
            size={14}
            className={cn('shrink-0 text-muted transition-transform duration-200', open && 'rotate-180')}
          />
        )}
      </button>

      <div
        className={cn(
          'fixed inset-x-3 bottom-20 z-50 origin-bottom overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-[var(--shadow-pop)] transition-all duration-200 ease-out sm:w-72 lg:inset-x-auto lg:bottom-28 lg:left-3 lg:origin-bottom-left',
          open
            ? 'pointer-events-auto scale-100 translate-y-0 opacity-100'
            : 'pointer-events-none scale-95 translate-y-1 opacity-0',
        )}
      >
        <p className="px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
          Demo accounts
        </p>
        <div className="max-h-64 overflow-y-auto">
          {demo.users.map((acc: any) => (
            <button
              key={acc.user_id}
              type="button"
              onClick={() => handleSwitch(acc)}
              className={cn(
                'flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-slate-50 cursor-pointer',
                currentUser?.user_id === acc.user_id && 'bg-brand-50/60',
              )}
            >
              <Avatar name={acc.name} size={32} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">{acc.name}</span>
                <span className="block truncate text-xs text-muted">{acc.note}</span>
              </span>
              {currentUser?.user_id === acc.user_id && (
                <BadgeCheck size={16} className="shrink-0 text-brand-600" />
              )}
            </button>
          ))}
        </div>
        {demo.reset && (
          <ResetDemoButton className="flex w-full items-center gap-2 border-t border-line px-4 py-2.5 text-left text-xs font-medium text-muted transition-colors hover:bg-slate-50 hover:text-ink cursor-pointer" />
        )}
      </div>
    </div>
  )
}
