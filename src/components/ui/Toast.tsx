import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react'
import { cn } from '@/lib/helpers'

const ToastContext = createContext(null)

const ICONS = {
  success: CheckCircle2,
  info: Info,
  error: AlertTriangle,
}
const TONES = {
  success: 'text-emerald-600',
  info: 'text-brand-600',
  error: 'text-red-600',
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const toast = useCallback(
    (message, type = 'success') => {
      const id = Math.random().toString(36).slice(2)
      setToasts((t) => [...t, { id, message, type }])
      setTimeout(() => dismiss(id), 3600)
    },
    [dismiss],
  )

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {mounted && createPortal(
        <div className="pointer-events-none fixed inset-x-4 bottom-5 z-[60] flex flex-col sm:left-auto sm:right-5 sm:w-96 gap-2.5">
          {toasts.map((t) => {
            const Icon = ICONS[t.type] || Info
            return (
              <div
                key={t.id}
                className="pointer-events-auto flex items-start gap-3 rounded-xl border border-line bg-surface px-4 py-3 shadow-[var(--shadow-pop)] animate-fade-in"
                role="status"
              >
                <Icon size={20} className={cn('mt-0.5 shrink-0', TONES[t.type])} />
                <p className="flex-1 text-sm font-medium text-ink">{t.message}</p>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  className="rounded p-0.5 text-slate-500 max-sm:-m-2 max-sm:p-2.5 transition-colors hover:text-ink cursor-pointer"
                  aria-label="Dismiss"
                >
                  <X size={16} />
                </button>
              </div>
            )
          })}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within <ToastProvider>')
  return ctx
}
