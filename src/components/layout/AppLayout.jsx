import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Search, FileText, Briefcase, UserRound, ClipboardCheck, Users,
  Building2, GraduationCap, Menu, X, LogOut, ChevronDown, FileCheck2,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Avatar } from '../ui'
import LogoLink from '../LogoLink'
import NotificationBell from '../NotificationBell'
import DemoSwitcher from '../DemoSwitcher'
import ThemeButton from '../ThemeButton'
import { useToast } from '../Toast'
import { cn } from '../../lib/helpers'
import { useEscape } from '../../lib/useEscape'
import { ROLE_LABEL } from '../../../shared/constants'

const NAV = {
  student: [
    { to: '/app', end: true, label: 'Dashboard', icon: LayoutDashboard },
    { to: '/app/browse', label: 'Find Internships', icon: Search },
    { to: '/app/applications', label: 'My Applications', icon: FileText },
    { to: '/app/internship', label: 'My Internship', icon: Briefcase },
    { to: '/app/profile', label: 'My Profile', icon: UserRound },
  ],
  administrator: [
    { to: '/app', end: true, label: 'Dashboard', icon: LayoutDashboard },
    { to: '/app/companies', label: 'Companies', icon: Building2 },
    { to: '/app/internships', label: 'Internships', icon: GraduationCap },
    { to: '/app/resumes', label: 'Resumes', icon: FileCheck2 },
    { to: '/app/users', label: 'Users', icon: Users },
    { to: '/app/profile', label: 'My Profile', icon: UserRound },
  ],
}

const staffNavItems = [
  { to: '/app', end: true, label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/applications', label: 'Applications', icon: ClipboardCheck },
  { to: '/app/students', label: 'My Students', icon: Users },
  { to: '/app/profile', label: 'My Profile', icon: UserRound },
]

export default function AppLayout() {
  const { currentUser, role, logout, demo } = useApp()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenu, setUserMenu] = useState(false)
  useEscape(mobileOpen, () => setMobileOpen(false))
  useEscape(userMenu, () => setUserMenu(false))

  const navItems = role === 'staff' ? staffNavItems : NAV[role] || []

  const roleTag = ROLE_LABEL[role]

  const handleLogout = async () => {
    const res = await logout()
    if (res && !res.ok) return toast(res.error, 'error')
    navigate('/login')
  }

  const SidebarInner = (
    <div className="flex h-full flex-col bg-brand-900">
      <div className="flex h-16 items-center justify-between px-5">
        <LogoLink variant="light" onClick={() => setMobileOpen(false)} />
        <button
          type="button"
          className="rounded-lg p-1.5 text-brand-200 hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
        >
          <X size={20} />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-brand-300">Menu</p>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => cn('nav-link', isActive && 'nav-link-active')}
          >
            <item.icon size={18} className="shrink-0" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <Avatar name={currentUser?.name} size={38} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{currentUser?.name}</p>
            <p className="truncate text-xs text-brand-200">{roleTag}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg p-2 text-brand-200 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{SidebarInner}</aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-brand-950/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64 animate-fade-in">{SidebarInner}</div>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface/85 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            className="rounded-lg p-2 text-muted hover:bg-slate-100 hover:text-ink lg:hidden cursor-pointer"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>
          <div className="lg:hidden">
            <LogoLink variant="dark" showText={false} />
          </div>

          <div className="ml-auto flex items-center gap-2">
            {/* The header's blur confines fixed children to it, so menu backdrops use the screen size */}
            {demo && <DemoSwitcher demo={demo} onSwitch={() => { setMobileOpen(false); setUserMenu(false) }} />}
            <ThemeButton />
            <NotificationBell />

            {/* User menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenu((s) => !s)}
                className="flex items-center gap-2 rounded-lg p-1 sm:pr-2 transition-colors hover:bg-slate-100 cursor-pointer"
                aria-label="Account menu"
                aria-expanded={userMenu}
              >
                <Avatar name={currentUser?.name} size={34} />
                <ChevronDown size={16} className={cn('hidden text-muted transition-transform sm:block', userMenu && 'rotate-180')} />
              </button>
              {userMenu && (
                <>
                  <div className="fixed left-0 top-0 z-10 h-screen w-screen" onClick={() => setUserMenu(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-[var(--shadow-pop)]">
                    <div className="border-b border-line px-4 py-3">
                      <p className="truncate text-sm font-semibold text-ink">{currentUser?.name}</p>
                      <p className="truncate text-xs text-muted">{currentUser?.email}</p>
                    </div>
                    <Link
                      to="/app/profile"
                      onClick={() => setUserMenu(false)}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-slate-50"
                    >
                      <UserRound size={16} />
                      My Profile
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50 cursor-pointer"
                    >
                      <LogOut size={16} />
                      Log out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Routed content */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {/* The key also includes the user, so switching role never keeps the last person's open form */}
          <div key={`${currentUser?.user_id} ${location.pathname}`} className="mx-auto max-w-6xl animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
