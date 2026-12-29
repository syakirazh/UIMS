'use client'

import { ROLES } from '../../../../../shared/constants'
import { RequireRole } from '@/components/layout/RouteGuards'
import CompanyDetail from '../../../../views/admin/CompanyDetail'

export default function CompanyDetailPage() {
  return (
    <RequireRole roles={[ROLES.ADMIN]}>
      <CompanyDetail />
    </RequireRole>
  )
}
