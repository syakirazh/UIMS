'use client'

import { useApp } from '../../context/AppContext'
import { ROLES } from '../../../shared/constants'
import StudentDashboard from '../../views/student/StudentDashboard'
import StaffDashboard from '../../views/staff/StaffDashboard'
import AdminDashboard from '../../views/admin/AdminDashboard'

export default function DashboardPage() {
  const { role } = useApp()
  if (role === ROLES.STUDENT) return <StudentDashboard />
  if (role === ROLES.STAFF) return <StaffDashboard />
  if (role === ROLES.ADMIN) return <AdminDashboard />
  return null
}
