'use client'

import { ROLES } from '../../../../shared/constants'
import { RequireRole } from '@/components/layout/RouteGuards'
import AdminInternships from '../../../views/admin/AdminInternships'

export default function AdminInternshipsPage() {
  return (
    <RequireRole roles={[ROLES.ADMIN]}>
      <AdminInternships />
    </RequireRole>
  )
}
