'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronDown } from 'lucide-react'
import ResetDemoButton from '@/components/demo/ResetDemoButton'

export default function DemoAccounts({ demo }: any) {
  const users: any[] = demo.users || []
  const [selectedUsername, setSelectedUsername] = useState(users[0]?.username || '')
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const selected = users.find((u) => u.username === selectedUsername) || users[0]

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [])

  const handleSignIn = () => {
    if (selected?.username) demo.loginAs(selected.username)
  }

  return (
    <div className="mt-6 border-t border-line pt-4">
      <div className="flex items-center justify-between text-[11px] text-muted">
        <span className="font-medium uppercase tracking-wider">Demo account</span>
      </div>

      <div className="mt-2 flex items-center gap-2" ref={containerRef}>
        <div className="relative min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-haspopup="listbox"
            aria-expanded={open}
            className="flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 text-left text-xs text-ink transition-colors hover:border-gold-500/60 focus-visible:border-gold-500 cursor-pointer"
          >
            <span className="truncate font-medium">
              {selected ? selected.name : 'Select demo account'}
            </span>
            <ChevronDown
              size={14}
              className={`shrink-0 text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
            />
          </button>

          <ul
            role="listbox"
            aria-label="Demo accounts"
            className={`absolute bottom-full left-0 right-0 z-30 mb-1.5 origin-bottom overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-[var(--shadow-pop)] transition-all duration-200 ease-out ${
              open
                ? 'pointer-events-auto scale-100 translate-y-0 opacity-100'
                : 'pointer-events-none scale-95 translate-y-1 opacity-0'
            }`}
          >
            {users.map((acc) => {
              const isSelected = acc.username === selected?.username
              return (
                <li key={acc.username}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setSelectedUsername(acc.username)
                      setOpen(false)
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      isSelected ? 'bg-brand-50 text-ink' : 'text-ink hover:bg-slate-50'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{acc.name}</span>
                      <span className="block truncate text-[11px] text-muted">{acc.note}</span>
                    </span>
                    {isSelected && <Check size={14} className="shrink-0 text-gold-600" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>

        <button
          type="button"
          onClick={handleSignIn}
          aria-label="Sign in with selected demo account"
          title="Sign in with selected demo account"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-ink transition-colors hover:border-gold-500/60 hover:bg-slate-50 cursor-pointer"
        >
          <ArrowRight size={15} />
        </button>
      </div>

      <div className="mt-2 flex justify-end">
        <ResetDemoButton className="inline-flex items-center gap-1 text-[11px] font-medium text-muted transition-colors hover:text-ink cursor-pointer" />
      </div>
    </div>
  )
}
