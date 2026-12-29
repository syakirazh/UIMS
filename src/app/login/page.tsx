'use client'

import Login from '../../views/public/Login'
import { RedirectIfAuthed } from '@/components/layout/RouteGuards'

export default function LoginPage() {
  return (
    <RedirectIfAuthed>
      <Login />
    </RedirectIfAuthed>
  )
}
