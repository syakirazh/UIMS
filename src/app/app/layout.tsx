'use client'

import AppLayout from '../../components/layout/AppLayout'
import { RequireAuth } from '@/components/layout/RouteGuards'

export default function ProtectedAppLayout({ children }) {
  return (
    <RequireAuth>
      <AppLayout>{children}</AppLayout>
    </RequireAuth>
  )
}
