'use client'

import { ROLES } from '../../../../shared/constants'
import { RequireRole } from '@/components/layout/RouteGuards'
import MyInternship from '../../../views/student/MyInternship'

export default function MyInternshipPage() {
  return (
    <RequireRole roles={[ROLES.STUDENT]}>
      <MyInternship />
    </RequireRole>
  )
}
