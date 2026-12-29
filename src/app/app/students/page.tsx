'use client'

import { Suspense } from 'react'
import { ROLES } from '../../../../shared/constants'
import { RequireRole } from '@/components/layout/RouteGuards'
import MyStudents from '../../../views/staff/MyStudents'

export default function MyStudentsPage() {
  return (
    <RequireRole roles={[ROLES.STAFF]}>
      <Suspense fallback={null}>
        <MyStudents />
      </Suspense>
    </RequireRole>
  )
}
