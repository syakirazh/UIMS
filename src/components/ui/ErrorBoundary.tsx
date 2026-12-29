import { Component, type ReactNode } from 'react'
import { USE_SERVER } from '@/lib/runtimeMode'
import { clearData, clearFiles } from '@/lib/storage'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  failed: boolean
}

// Shown instead of a blank page when something breaks. Kept free of app state, which may be the cause.
export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  reset = async () => {
    clearData()
    await clearFiles().catch(() => {})
    window.location.assign('/')
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div role="alert" className="card max-w-md p-6 text-center">
          <h1 className="text-xl font-bold text-ink">Something went wrong</h1>
          <p className="mt-2 text-sm text-muted">
            {USE_SERVER
              ? 'Reload the page. Your saved work is safe.'
              : 'Try reloading first. If this keeps happening, reset the demo data. That deletes every change made in this browser and brings back the original data.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {!USE_SERVER && <button type="button" onClick={this.reset} className="btn-danger">Reset demo data</button>}
            <button type="button" onClick={() => window.location.reload()} className="btn-primary">Reload</button>
          </div>
        </div>
      </div>
    )
  }
}
