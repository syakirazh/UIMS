'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Search, Menu, X, LogOut, PanelLeftClose, Settings as SettingsIcon } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { Avatar } from '@/components/ui/Primitives'
import LogoLink from '@/components/layout/LogoLink'
import NotificationBell from '@/components/account/NotificationBell'
import DemoSwitcher from '@/components/demo/DemoSwitcher'
import ThemeButton from '@/components/theme/ThemeButton'
import LanguageToggle from '@/components/theme/LanguageToggle'
import CommandPalette from '@/components/layout/CommandPalette'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { useTheme } from '@/lib/theme'
import { useLanguage } from '@/lib/translations'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/helpers'
import { useEscape } from '@/lib/useEscape'
import { ROLE_LABEL } from '@shared/constants'
import { SIDEBAR_NAV_BY_ROLE } from '@/components/layout/sidebarConfig'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { currentUser, role, logout, demo, lastRealtimeEvent } = useApp()
  const { dark } = useTheme()
  const { translate } = useLanguage()
  const toast = useToast()
  const router = useRouter()
  const pathname = usePathname()

  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState<any>(null)
  const openCommandPalette = () =>
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))

  useEscape(mobileOpen, () => setMobileOpen(false))
  useEffect(() => {
    if (lastRealtimeEvent?.message) toast(lastRealtimeEvent.message, 'info')
  }, [lastRealtimeEvent])

  const navItems = SIDEBAR_NAV_BY_ROLE[role] || []
  const roleTag = ROLE_LABEL[role]

  const handleLogout = () => {
    setConfirmLogout({
      title: 'Log out of UIMS?',
      message: 'You will need to sign in again to access your dashboard.',
      label: 'Log out',
      danger: true,
      run: async () => {
        const res = await logout()
        if (res && !res.ok) return toast(res.error, 'error')
        router.push('/login')
      },
    })
  }

  const renderSidebar = (isMobile = false) => {
    const isNarrow = !isMobile && collapsed
    return (
      <div className="flex h-full flex-col overflow-hidden border-r border-line bg-surface transition-colors duration-200">
        <div
          className={cn(
            'flex h-14 items-center border-b border-line/70 transition-all duration-300',
            isNarrow ? 'justify-center px-2' : 'justify-between px-3.5',
          )}
        >
          <div
            className={cn(
              'flex h-8 items-center overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
              isNarrow ? 'max-w-0 -translate-x-2 opacity-0' : 'max-w-[180px] translate-x-0 opacity-100',
            )}
          >
            <LogoLink
              variant={dark ? 'light' : 'dark'}
              onClick={() => setMobileOpen(false)}
            />
          </div>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-slate-100 hover:text-ink cursor-pointer"
              aria-label="Close menu"
            >
              <X size={17} />
            </button>
          ) : collapsed ? (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 hover:scale-105 hover:bg-slate-100/80 active:scale-95 cursor-pointer"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <img
                src="/uims-brand-mark.svg"
                alt="UIMS"
                className="h-6 w-6 object-contain"
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-muted transition-all duration-200 hover:bg-slate-100 hover:text-ink active:scale-95 cursor-pointer"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose size={17} />
            </button>
          )}
        </div>

        {/* Quick jump search trigger: matches app .input tokens */}
        <div className={cn('px-2.5 pt-3', isNarrow && 'flex justify-center')}>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false)
              openCommandPalette()
            }}
            title={isNarrow ? 'Quick jump (Ctrl+K)' : undefined}
            aria-label="Open quick navigation"
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--input-border)',
            }}
            className={cn(
              'flex h-9 items-center overflow-hidden whitespace-nowrap rounded-xl border text-[13px] font-medium text-muted transition-all duration-200 hover:border-gold-500/70 hover:text-ink cursor-pointer',
              isNarrow ? 'w-9 justify-center px-0' : 'w-full gap-2.5 px-3',
            )}
          >
            <Search size={13} className="shrink-0" />
            <span
              className={cn(
                'truncate transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                isNarrow ? 'max-w-0 opacity-0' : 'max-w-[160px] opacity-100',
              )}
            >
              {translate('action.quickJump')}
            </span>
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden px-2.5 py-3">
          {navItems.map((item) => {
            const isActive = item.end
              ? pathname === item.to
              : pathname === item.to || pathname?.startsWith(`${item.to}/`)
            const label = translate(item.labelKey)
            return (
              <Link
                key={item.to}
                href={item.to}
                onClick={() => setMobileOpen(false)}
                title={isNarrow ? label : undefined}
                aria-label={isNarrow ? label : undefined}
                className={cn(
                  'flex h-9 items-center overflow-hidden whitespace-nowrap rounded-xl text-[13px] font-medium transition-all duration-200',
                  isNarrow ? 'mx-auto w-9 justify-center gap-0 px-0' : 'w-full gap-2.5 px-[11px]',
                  isActive
                    ? 'bg-brand-50 text-ink font-semibold'
                    : 'text-muted hover:bg-slate-100/80 hover:text-ink',
                )}
              >
                <item.icon
                  size={16}
                  className={cn('shrink-0 transition-colors duration-200', isActive ? 'text-gold-600' : 'text-muted')}
                />
                <span
                  className={cn(
                    'truncate transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                    isNarrow ? 'max-w-0 opacity-0' : 'max-w-[160px] opacity-100',
                  )}
                >
                  {label}
                </span>
              </Link>
            )
          })}
        </nav>

        <div className="space-y-2 border-t border-line/70 px-2.5 py-2.5">
          {demo && (
            <div className={cn(isNarrow && 'flex justify-center')}>
              <DemoSwitcher
                demo={demo}
                compact={isNarrow}
                onSwitch={() => setMobileOpen(false)}
              />
            </div>
          )}
          <div
            className={cn(
              'flex items-center',
              isNarrow ? 'flex-col gap-1' : 'justify-center gap-2',
            )}
          >
            <ThemeButton />
            <NotificationBell />
            <Link
              href="/app/settings"
              onClick={() => setMobileOpen(false)}
              title={translate('nav.settings')}
              aria-label={translate('nav.settings')}
              className={cn(
                'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors duration-200',
                pathname === '/app/settings'
                  ? 'bg-brand-50 text-gold-600'
                  : 'text-muted hover:bg-slate-100 hover:text-ink',
              )}
            >
              <SettingsIcon size={16} />
            </Link>
            {!isNarrow && <LanguageToggle />}
          </div>
        </div>

        {/* Footer user row: whole profile area links to /app/profile */}
        <div className="border-t border-line p-2.5">
          <div
            className={cn(
              'flex items-center overflow-hidden',
              isNarrow ? 'flex-col gap-1.5' : 'gap-1',
            )}
          >
            <Link
              href="/app/profile"
              onClick={() => setMobileOpen(false)}
              title={currentUser?.name}
              className={cn(
                'flex min-w-0 items-center rounded-xl transition-colors duration-200 hover:bg-slate-100/70',
                isNarrow ? 'justify-center gap-0 p-1' : 'flex-1 gap-2.5 px-1.5 py-1.5',
              )}
            >
              <Avatar name={currentUser?.name} size={32} className="shrink-0" />
              <span
                className={cn(
                  'min-w-0 flex-1 overflow-hidden leading-tight transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                  isNarrow ? 'max-w-0 opacity-0' : 'max-w-[140px] opacity-100',
                )}
              >
                <span className="block truncate text-xs font-semibold text-ink">{currentUser?.name}</span>
                <span className="block truncate text-[11px] text-muted">{roleTag}</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-muted transition-colors duration-200 hover:bg-red-50 hover:text-red-600 active:scale-95 cursor-pointer"
              aria-label={translate('action.logout')}
              title={translate('action.logout')}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-canvas transition-colors duration-200 lg:flex">
      <aside
        style={{
          width: collapsed ? 68 : 256,
          transition: 'width 350ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="fixed inset-y-0 left-0 z-30 hidden overflow-hidden will-change-[width] lg:block"
      >
        {renderSidebar(false)}
      </aside>

      <div
        className={cn(
          'fixed inset-0 z-40 transition-opacity duration-200 lg:hidden',
          mobileOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        <div
          className="absolute inset-0 bg-brand-950/60 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
        <div
          className={cn(
            'absolute inset-y-0 left-0 w-64 transition-transform duration-300 ease-out',
            mobileOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          {renderSidebar(true)}
        </div>
      </div>

      {/* Main column: full height on desktop, no top bar */}
      <div
        style={{
          '--sidebar-w': collapsed ? '68px' : '256px',
          transition: 'padding-left 350ms cubic-bezier(0.22, 1, 0.36, 1)',
        } as React.CSSProperties}
        className="flex min-h-screen flex-1 flex-col will-change-[padding-left] lg:pl-[var(--sidebar-w)]"
      >
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-surface/85 px-3 backdrop-blur-md lg:hidden">
          <button
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-slate-100 hover:text-ink cursor-pointer"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={18} />
          </button>
          <LogoLink variant={dark ? 'light' : 'dark'} />
          <div className="ml-auto flex items-center gap-1">
            <ThemeButton />
            <NotificationBell />
          </div>
        </header>

        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-7 lg:py-6">
          <div key={`${currentUser?.user_id} ${pathname}`} className="mx-auto max-w-6xl animate-fade-in">
            {children}
          </div>
        </main>
      </div>
      <CommandPalette />
      <ConfirmModal confirm={confirmLogout} onClose={() => setConfirmLogout(null)} />
    </div>
  )
}
