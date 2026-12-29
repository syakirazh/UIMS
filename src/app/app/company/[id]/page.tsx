'use client'

import { ROLES } from '../../../../../shared/constants'
import { RequireRole } from '@/components/layout/RouteGuards'
import CompanyView from '../../../../views/student/CompanyView'

export default function CompanyViewPage() {
  return (
    <RequireRole roles={[ROLES.STUDENT]}>
      <CompanyView />
    </RequireRole>
  )
}
