'use client'

import { useApp } from '../../../context/AppContext'
import { ROLES } from '../../../../shared/constants'
import { RequireRole } from '@/components/layout/RouteGuards'
import StudentApplications from '../../../views/student/Applications'
import ReviewApplications from '../../../views/staff/ReviewApplications'

export default function ApplicationsPage() {
  const { role } = useApp()
  return (
    <RequireRole roles={[ROLES.STUDENT, ROLES.STAFF]}>
      {role === ROLES.STUDENT ? <StudentApplications /> : <ReviewApplications />}
    </RequireRole>
  )
}
