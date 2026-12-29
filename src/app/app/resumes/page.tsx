'use client'

import { ROLES } from '../../../../shared/constants'
import { RequireRole } from '@/components/layout/RouteGuards'
import Resumes from '../../../views/admin/Resumes'

export default function ResumesPage() {
  return (
    <RequireRole roles={[ROLES.ADMIN]}>
      <Resumes />
    </RequireRole>
  )
}
