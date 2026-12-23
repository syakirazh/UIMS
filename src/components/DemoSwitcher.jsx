import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BadgeCheck, ChevronDown, Repeat } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { cn, needsResume } from '../lib/helpers'
import { useEscape } from '../lib/useEscape'
import ResetDemoButton from './ResetDemoButton'
import { useToast } from './Toast'
import { Avatar } from './ui'

// "Switch role" in the top bar: in the demo without a server, and on the website for demo accounts only
export default function DemoSwitcher({ demo, onSwitch }) {
  const { data, currentUser } = useApp()
  const navigate = useNavigate()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  useEscape(open, () => setOpen(false))

  const handleSwitch = async (acc) => {
    setOpen(false)
    onSwitch()
    const { ok, error, user } = await demo.switchTo(acc)
    if (!ok) return toast(error, 'error')
    const student = data.students.find((s) => s.user_id === user?.user_id)
    // Same landing page as logging in: students without a resume start on their profile
    navigate(student && needsResume(student) ? '/app/profile' : '/app')
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        className="btn-secondary btn-sm"
        aria-expanded={open}
        aria-label="Switch role"
        title="Switch role"
      >
        <Repeat size={15} />
        <span className="hidden sm:inline">Switch role</span>
        <ChevronDown size={15} className={cn('hidden transition-transform sm:block', open && 'rotate-180')} />
      </button>
      {open && (
        <>
          <div className="fixed left-0 top-0 z-10 h-screen w-screen" onClick={() => setOpen(false)} />
          {/* On a phone the menu spans the screen, so it can't run off the left edge */}
          <div className="fixed inset-x-4 top-16 z-20 overflow-hidden sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-72 rounded-xl border border-line bg-surface py-1 shadow-[var(--shadow-pop)]">
            <p className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-muted">
              Demo accounts
            </p>
            {demo.users.map((acc) => (
              <button
                key={acc.user_id}
                type="button"
                onClick={() => handleSwitch(acc)}
                className={cn(
                  'flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-slate-50 cursor-pointer',
                  currentUser?.user_id === acc.user_id && 'bg-brand-50/60',
                )}
              >
                <Avatar name={acc.name} size={34} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{acc.name}</span>
                  <span className="block truncate text-xs text-muted">{acc.note}</span>
                </span>
                {currentUser?.user_id === acc.user_id && (
                  <BadgeCheck size={16} className="shrink-0 text-brand-600" />
                )}
              </button>
            ))}
            {demo.reset && <ResetDemoButton className="flex w-full items-center gap-2 border-t border-line px-4 py-3 text-left text-sm font-medium text-muted transition-colors hover:bg-slate-50 hover:text-ink cursor-pointer" />}
          </div>
        </>
      )}
    </div>
  )
}
