'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useApp } from '@/context/AppContext'
import { ROLES } from '@shared/constants'
import { needsResume } from '@/lib/helpers'
import LoadingScreen from '@/components/ui/LoadingScreen'

const SIGN_IN_STEPS = [
  'Signed in successfully.',
  'Loading your dashboard...',
  'Almost ready...',
]

const SIGN_OUT_STEPS = [
  'Signing out...',
]

export function useHomePath() {
  const { role, profile } = useApp()
  return role === ROLES.STUDENT && needsResume(profile) ? '/app/profile' : '/app'
}

export function RequireAuth({ children }) {
  const { currentUser, hydrated = true, loggedOut = false } = useApp()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (hydrated && !currentUser) {
      router.replace(`/login${pathname && pathname !== '/app' ? `?from=${encodeURIComponent(pathname)}` : ''}`)
    }
  }, [hydrated, currentUser, pathname, router])

  if (!hydrated || !currentUser) {
    return <LoadingScreen steps={loggedOut ? SIGN_OUT_STEPS : undefined} />
  }
  return children
}

export function RedirectIfAuthed({ children }) {
  const { currentUser } = useApp()
  const home = useHomePath()
  const router = useRouter()

  useEffect(() => {
    if (!currentUser) return
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
    const from = params?.get('from')
    const isSafeAppPath = Boolean(from && (from === '/app' || from.startsWith('/app/')) && !from.startsWith('//') && !from.includes('\\'))
    const target = home === '/app' && isSafeAppPath ? from : home
    router.replace(target)
  }, [currentUser, home, router])

  if (currentUser) return <LoadingScreen steps={SIGN_IN_STEPS} />
  return children
}

export function RequireRole({ roles, children }) {
  const { role } = useApp()
  const home = useHomePath()
  const router = useRouter()
  const allowed = roles.includes(role)

  useEffect(() => {
    if (role && !allowed) router.replace(home)
  }, [role, allowed, home, router])

  if (!allowed) return <LoadingScreen />
  return children
}
