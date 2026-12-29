import {
  LayoutDashboard,
  Search,
  FileText,
  Briefcase,
  ClipboardCheck,
  Users,
  Building2,
  GraduationCap,
  FileCheck2,
  MessageSquare,
} from 'lucide-react'

export interface SidebarNavItem {
  to: string
  end?: boolean
  label: string
  labelKey: string
  icon: typeof LayoutDashboard
}

export const SIDEBAR_NAV_BY_ROLE: Record<string, SidebarNavItem[]> = {
  student: [
    { to: '/app', end: true, label: 'Dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
    { to: '/app/browse', label: 'Find Internships', labelKey: 'nav.browse', icon: Search },
    { to: '/app/applications', label: 'My Applications', labelKey: 'nav.applications', icon: FileText },
    { to: '/app/internship', label: 'My Internship', labelKey: 'nav.internship', icon: Briefcase },
    { to: '/app/messages', label: 'Messages', labelKey: 'nav.messages', icon: MessageSquare },
  ],
  administrator: [
    { to: '/app', end: true, label: 'Dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
    { to: '/app/companies', label: 'Companies', labelKey: 'nav.companies', icon: Building2 },
    { to: '/app/internships', label: 'Internships', labelKey: 'nav.internships', icon: GraduationCap },
    { to: '/app/resumes', label: 'Resumes', labelKey: 'nav.resumes', icon: FileCheck2 },
    { to: '/app/users', label: 'Users', labelKey: 'nav.users', icon: Users },
    { to: '/app/messages', label: 'Messages', labelKey: 'nav.messages', icon: MessageSquare },
  ],
  staff: [
    { to: '/app', end: true, label: 'Dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
    { to: '/app/applications', label: 'Applications', labelKey: 'nav.reviewApps', icon: ClipboardCheck },
    { to: '/app/students', label: 'My Students', labelKey: 'nav.students', icon: Users },
    { to: '/app/messages', label: 'Messages', labelKey: 'nav.messages', icon: MessageSquare },
  ],
}
