import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/helpers'

export function Modal({ open, onClose, title, description, children, footer, size = 'md' }: any) {
  const [rendered, setRendered] = useState(open)
  const [visible, setVisible] = useState(false)
  const snapshotRef = useRef({ title, description, children, footer, size })

  if (open) {
    snapshotRef.current = { title, description, children, footer, size }
  }

  const display = open ? { title, description, children, footer, size } : snapshotRef.current

  useEffect(() => {
    if (open) {
      setRendered(true)
      let inner = 0
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setVisible(true))
      })
      return () => {
        cancelAnimationFrame(outer)
        if (inner) cancelAnimationFrame(inner)
      }
    }
    setVisible(false)
    const timer = setTimeout(() => setRendered(false), 220)
    return () => clearTimeout(timer)
  }, [open])

  const dirty = useRef(false)
  const [asking, setAsking] = useState(false)
  useEffect(() => { dirty.current = false; setAsking(false) }, [open])

  // Move the keyboard into the pop-up, keep it there, and put it back afterwards.
  // Remembered while rendering, because an autoFocus button takes focus before effects run.
  const dialog = useRef(null)
  const returnTo = useRef(null)
  if (open && !returnTo.current) returnTo.current = document.activeElement
  useEffect(() => {
    if (!open || !dialog.current) return
    if (!dialog.current.contains(document.activeElement)) dialog.current.focus()
    return () => {
      try { returnTo.current?.focus?.() } catch { /* element may be unmounted */ }
      returnTo.current = null
    }
  }, [open])

  const keepFocusInside = (e) => {
    if (e.key !== 'Tab' || !dialog.current) return
    const items = [...dialog.current.querySelectorAll('a[href], button, input, select, textarea, iframe')].filter((el) => !el.disabled)
    const atStart = document.activeElement === dialog.current || document.activeElement === items[0]
    if (e.shiftKey && atStart) { e.preventDefault(); items.at(-1)?.focus() }
    else if (!e.shiftKey && document.activeElement === items.at(-1)) { e.preventDefault(); items[0].focus() }
  }

  const keepEditing = () => { setAsking(false); dialog.current?.focus() }
  const markDirty = () => { dirty.current = true }
  const requestClose = () => {
    if (asking) keepEditing()
    else if (dirty.current) setAsking(true)
    else onClose?.()
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && requestClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose, asking])

  if (!rendered) return null

  const sizes: Record<string, string> = { sm: 'max-w-[360px]', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-3xl' }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div
        className={cn(
          'absolute inset-0 bg-brand-950/55 backdrop-blur-sm transition-opacity duration-200 ease-out',
          visible ? 'opacity-100' : 'opacity-0',
        )}
        onClick={requestClose}
        aria-hidden="true"
      />
      <div
        ref={dialog}
        tabIndex={-1}
        onKeyDown={keepFocusInside}
        role="dialog"
        aria-modal="true"
        aria-label={display.title}
        className={cn(
          'card relative z-10 w-full outline-none overflow-hidden rounded-b-none sm:rounded-2xl shadow-[var(--shadow-pop)] transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
          visible ? 'scale-100 translate-y-0 opacity-100' : 'scale-95 translate-y-2 opacity-0',
          sizes[display.size],
        )}
      >
        {(display.title || onClose) && (
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-3.5">
            <div>
              {display.title && <h2 className="text-base font-semibold text-ink">{display.title}</h2>}
              {display.description && <p className="mt-0.5 text-xs text-muted">{display.description}</p>}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={requestClose}
                className="-mr-1.5 rounded-lg p-1 text-slate-500 max-sm:p-2 transition-colors duration-200 hover:bg-slate-100 hover:text-ink cursor-pointer"
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}
        <div
          className="max-h-[70vh] overflow-y-auto px-5 py-4"
          onInput={(e) => (e.target as HTMLInputElement).type !== 'search' && markDirty()}
          onClick={(e) => (e.target as HTMLElement).closest('[data-input]') && markDirty()}
        >
          {display.children}
        </div>
        {asking ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-t border-amber-200 bg-amber-50 px-5 py-3.5">
            <p className="text-xs font-medium text-amber-900">Close without saving? Your changes will be lost.</p>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="btn-danger btn-sm">Discard</button>
              <button type="button" onClick={keepEditing} className="btn-primary btn-sm" autoFocus>Keep editing</button>
            </div>
          </div>
        ) : display.footer && <div className="flex justify-end gap-2 border-t border-line bg-slate-50/60 px-5 py-3">{display.footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
