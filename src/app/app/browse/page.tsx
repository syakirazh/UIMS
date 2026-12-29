'use client'

import { ROLES } from '../../../../shared/constants'
import { RequireRole } from '@/components/layout/RouteGuards'
import Browse from '../../../views/student/Browse'

export default function BrowsePage() {
  return (
    <RequireRole roles={[ROLES.STUDENT]}>
      <Browse />
    </RequireRole>
  )
}
