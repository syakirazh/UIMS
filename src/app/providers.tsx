'use client'

import ErrorBoundary from '@/components/ui/ErrorBoundary'
import ServiceWorkerRegistrar from '@/components/layout/ServiceWorkerRegistrar'
import NetworkStatusToast from '@/components/layout/NetworkStatusToast'
import { AppProvider } from '../context/AppContext'
import { ToastProvider } from '@/components/ui/Toast'

export default function Providers({ children }) {
  return (
    <ErrorBoundary>
      <ServiceWorkerRegistrar />
      <NetworkStatusToast />
      <AppProvider>
        <ToastProvider>{children}</ToastProvider>
      </AppProvider>
    </ErrorBoundary>
  )
}
