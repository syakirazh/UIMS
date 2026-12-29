'use client'

import { useEffect } from 'react'

export default function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/uims-service-worker.js').catch(() => {
      // Service worker registration is best-effort and must never break app startup
    })
  }, [])

  return null
}
