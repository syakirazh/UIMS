'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search, LayoutDashboard, Building2, FileText, Briefcase, Users,
  FileCheck2, GraduationCap, UserRound, Moon, Sun, Globe,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useTheme } from '@/lib/theme'
import { useLanguage } from '@/lib/translations'
import { ROLES } from '@shared/constants'

interface CommandItem {
  id: string
  label: string
  group: string
  icon: typeof Search
  action: () => void
}

export default function CommandPalette() {
  const { role } = useApp()
  const { dark, setTheme } = useTheme()
  const { language, setLanguage } = useLanguage()
  const router = useRouter()

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((prev) => !prev)
      } else if (event.key === 'Escape') {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const commands = useMemo<CommandItem[]>(() => {
    const go = (path: string) => () => {
      setOpen(false)
      setQuery('')
      router.push(path)
    }

    const base: CommandItem[] = [
      { id: 'dashboard', label: 'Dashboard', group: 'Navigate', icon: LayoutDashboard, action: go('/app') },
      { id: 'profile', label: 'My Profile & Privacy', group: 'Navigate', icon: UserRound, action: go('/app/profile') },
    ]

    if (role === ROLES.STUDENT) {
      base.push(
        { id: 'browse', label: 'Find Internships', group: 'Navigate', icon: Search, action: go('/app/browse') },
        { id: 'applications', label: 'My Applications', group: 'Navigate', icon: FileText, action: go('/app/applications') },
        { id: 'internship', label: 'My Internship', group: 'Navigate', icon: Briefcase, action: go('/app/internship') },
      )
    } else if (role === ROLES.STAFF) {
      base.push(
        { id: 'review', label: 'Review Applications', group: 'Navigate', icon: FileText, action: go('/app/applications') },
        { id: 'students', label: 'My Students', group: 'Navigate', icon: Users, action: go('/app/students') },
      )
    } else if (role === ROLES.ADMIN) {
      base.push(
        { id: 'companies', label: 'Companies', group: 'Navigate', icon: Building2, action: go('/app/companies') },
        { id: 'internships', label: 'Internships', group: 'Navigate', icon: GraduationCap, action: go('/app/internships') },
        { id: 'resumes', label: 'Resumes', group: 'Navigate', icon: FileCheck2, action: go('/app/resumes') },
        { id: 'users', label: 'Users', group: 'Navigate', icon: Users, action: go('/app/users') },
      )
    }

    base.push(
      {
        id: 'theme',
        label: dark ? 'Switch to Light theme' : 'Switch to Dark theme',
        group: 'Preferences',
        icon: dark ? Sun : Moon,
        action: () => {
          setTheme(dark ? 'light' : 'dark')
          setOpen(false)
        },
      },
      {
        id: 'language',
        label: language === 'en' ? 'Tukar ke Bahasa Melayu (BM)' : 'Switch to English (EN)',
        group: 'Preferences',
        icon: Globe,
        action: () => {
          setLanguage(language === 'en' ? 'bm' : 'en')
          setOpen(false)
        },
      },
    )

    return base
  }, [role, dark, setTheme, language, setLanguage, router])

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    if (!trimmed) return commands
    return commands.filter(
      (item) => item.label.toLowerCase().includes(trimmed) || item.group.toLowerCase().includes(trimmed),
    )
  }, [commands, query])

  return (
    <div
      className={`fixed inset-0 z-50 flex items-start justify-center bg-brand-950/55 px-4 pt-[10vh] backdrop-blur-sm transition-opacity duration-200 ${
        open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <div className="fixed inset-0" onClick={() => setOpen(false)} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick navigation"
        className={`relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-pop)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? 'translate-y-0 scale-100 opacity-100' : '-translate-y-2 scale-95 opacity-0'
        }`}
      >
        <div className="flex items-center gap-2.5 border-b border-line px-3.5 py-2.5">
          <Search size={15} className="shrink-0 text-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a page or preference..."
            className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
          />
        </div>

        <ul className="max-h-96 space-y-0.5 overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs text-muted">No matching commands.</li>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={item.action}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-ink transition-colors duration-150 hover:bg-slate-100/80 cursor-pointer"
                  >
                    <Icon size={15} className="shrink-0 text-gold-600" />
                    <span className="flex-1 font-medium">{item.label}</span>
                    <span className="text-[11px] text-muted">{item.group}</span>
                  </button>
                </li>
              )
            })
          )}
        </ul>
      </div>
    </div>
  )
}
