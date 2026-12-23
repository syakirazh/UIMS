import { useEffect, useRef } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router-dom'
import { useApp } from './context/AppContext'
import { ROLES } from '../shared/constants'
import AppLayout from './components/layout/AppLayout'
import { needsResume } from './lib/helpers'

// Public
import Landing from './pages/public/Landing'
import Login from './pages/public/Login'
import Register from './pages/public/Register'

// Student
import StudentDashboard from './pages/student/StudentDashboard'
import Browse from './pages/student/Browse'
import CompanyView from './pages/student/CompanyView'
import StudentApplications from './pages/student/Applications'
import MyInternship from './pages/student/MyInternship'

// Staff
import StaffDashboard from './pages/staff/StaffDashboard'
import ReviewApplications from './pages/staff/ReviewApplications'
import MyStudents from './pages/staff/MyStudents'

// Admin
import AdminDashboard from './pages/admin/AdminDashboard'
import Companies from './pages/admin/Companies'
import CompanyDetail from './pages/admin/CompanyDetail'
import AdminInternships from './pages/admin/AdminInternships'
import Users from './pages/admin/Users'
import Resumes from './pages/admin/Resumes'

// Shared
import Profile from './pages/Profile'

function RequireAuth({ children }) {
  const { currentUser, loggedOut } = useApp()
  const location = useLocation()
  if (!currentUser) return <Navigate to="/login" state={loggedOut ? null : { from: location.pathname + location.search }} replace />
  return children
}

// Students must upload a resume before they can apply, so they start on their profile
function useHomePath() {
  const { role, profile } = useApp()
  return role === ROLES.STUDENT && needsResume(profile) ? '/app/profile' : '/app'
}

// Also decides where people land after logging in or registering
function RedirectIfAuthed({ children }) {
  const { currentUser } = useApp()
  const location = useLocation()
  const home = useHomePath()
  if (!currentUser) return children
  return <Navigate to={home === '/app' ? location.state?.from || home : home} replace />
}

function RequireRole({ roles, children }) {
  const { role } = useApp()
  const home = useHomePath()
  if (!roles.includes(role)) return <Navigate to={home} replace />
  return children
}

function DashboardHome() {
  const { role } = useApp()
  if (role === ROLES.STUDENT) return <StudentDashboard />
  if (role === ROLES.STAFF) return <StaffDashboard />
  if (role === ROLES.ADMIN) return <AdminDashboard />
  return <Navigate to="/login" replace />
}

// /app/applications means different things to students and staff
function ApplicationsRoute() {
  const { role } = useApp()
  if (role === ROLES.STUDENT) return <StudentApplications />
  if (role === ROLES.STAFF) return <ReviewApplications />
  return <Navigate to="/app" replace />
}

// New pages open at the top; going back returns to where the person was on that page
function useScrollPosition() {
  const { pathname, key } = useLocation()
  const isBack = useNavigationType() === 'POP'
  const positions = useRef({})

  useEffect(() => {
    const top = isBack ? positions.current[key] : 0
    if (top !== undefined) window.scrollTo({ top, behavior: 'instant' })
  }, [pathname])

  useEffect(() => {
    const remember = () => { positions.current[key] = window.scrollY }
    window.addEventListener('scroll', remember, { passive: true })
    return () => window.removeEventListener('scroll', remember)
  }, [key])
}

export default function App() {
  useScrollPosition()
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<RedirectIfAuthed><Login /></RedirectIfAuthed>} />
      <Route path="/register" element={<RedirectIfAuthed><Register /></RedirectIfAuthed>} />

      {/* Authenticated app shell */}
      <Route path="/app" element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route index element={<DashboardHome />} />

        {/* Student */}
        <Route path="browse" element={<RequireRole roles={[ROLES.STUDENT]}><Browse /></RequireRole>} />
        <Route path="company/:id" element={<RequireRole roles={[ROLES.STUDENT]}><CompanyView /></RequireRole>} />
        <Route path="internship" element={<RequireRole roles={[ROLES.STUDENT]}><MyInternship /></RequireRole>} />

        {/* Staff */}
        <Route path="students" element={<RequireRole roles={[ROLES.STAFF]}><MyStudents /></RequireRole>} />

        {/* Student + Staff share this path */}
        <Route path="applications" element={<RequireRole roles={[ROLES.STUDENT, ROLES.STAFF]}><ApplicationsRoute /></RequireRole>} />

        {/* Admin */}
        <Route path="companies" element={<RequireRole roles={[ROLES.ADMIN]}><Companies /></RequireRole>} />
        <Route path="companies/:id" element={<RequireRole roles={[ROLES.ADMIN]}><CompanyDetail /></RequireRole>} />
        <Route path="internships" element={<RequireRole roles={[ROLES.ADMIN]}><AdminInternships /></RequireRole>} />
        <Route path="resumes" element={<RequireRole roles={[ROLES.ADMIN]}><Resumes /></RequireRole>} />
        <Route path="users" element={<RequireRole roles={[ROLES.ADMIN]}><Users /></RequireRole>} />

        {/* Shared */}
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
