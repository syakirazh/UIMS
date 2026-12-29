'use client'

import StatusPage from '@/components/ui/StatusPage'

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return <StatusPage code="500" onRetry={reset} />
}
