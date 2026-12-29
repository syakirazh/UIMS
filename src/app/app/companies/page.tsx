'use client'

import { ROLES } from '../../../../shared/constants'
import { RequireRole } from '@/components/layout/RouteGuards'
import Companies from '../../../views/admin/Companies'

export default function CompaniesPage() {
  return (
    <RequireRole roles={[ROLES.ADMIN]}>
      <Companies />
    </RequireRole>
  )
}
