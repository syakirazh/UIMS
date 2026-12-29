'use client'

import { ROLES } from '../../../../shared/constants'
import { RequireRole } from '@/components/layout/RouteGuards'
import Users from '../../../views/admin/Users'

export default function UsersPage() {
  return (
    <RequireRole roles={[ROLES.ADMIN]}>
      <Users />
    </RequireRole>
  )
}
