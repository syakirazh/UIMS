'use client'

import Link from 'next/link'
import { useApp } from '@/context/AppContext'
import { Logo } from '@/components/ui/Primitives'

// Clickable logo: the account's dashboard when signed in, otherwise the landing page.
export default function LogoLink({ onClick, ...logoProps }: { onClick?: () => void; variant?: 'light' | 'dark'; showText?: boolean; className?: string }) {
  const { currentUser } = useApp()

  const handleClick = () => {
    window.scrollTo(0, 0)
    onClick?.()
  }

  return (
    <Link
      href={currentUser ? '/app' : '/'}
      onClick={handleClick}
      className="inline-flex rounded-lg"
      aria-label={currentUser ? 'UIMS, go to dashboard' : 'UIMS, go to home page'}
    >
      <Logo {...logoProps} />
    </Link>
  )
}
