import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../lib/helpers'

export function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  // Closing by accident (outside click, Escape, X) must not lose typed work, so ask first.
  // The form's own Cancel button still closes straight away.
  const dirty = useRef(false)
  const [asking, setAsking] = useState(false)
  useEffect(() => { dirty.current = false; setAsking(false) }, [open])

  // Move the keyboard into the pop-up, keep it there, and put it back afterwards.
  // Remembered while rendering, because an autoFocus button takes focus before effects run.
  const dialog = useRef(null)
  const returnTo = useRef(null)
  if (open && !returnTo.current) returnTo.current = document.activeElement
  useEffect(() => {
    if (!open) return
    if (!dialog.current.contains(document.activeElement)) dialog.current.focus()
    return () => { returnTo.current?.focus(); returnTo.current = null }
  }, [open])

  const keepFocusInside = (e) => {
    if (e.key !== 'Tab') return
    const items = [...dialog.current.querySelectorAll('a[href], button, input, select, textarea, iframe')].filter((el) => !el.disabled)
    const atStart = document.activeElement === dialog.current || document.activeElement === items[0]
    if (e.shiftKey && atStart) { e.preventDefault(); items.at(-1)?.focus() }
    else if (!e.shiftKey && document.activeElement === items.at(-1)) { e.preventDefault(); items[0].focus() }
  }

  const keepEditing = () => { setAsking(false); dialog.current.focus() }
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

  if (!open) return null

  const sizes = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-3xl' }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div
        className="absolute inset-0 bg-brand-950/60 backdrop-blur-sm animate-fade-in"
        onClick={requestClose}
        aria-hidden="true"
      />
      <div
        ref={dialog}
        tabIndex={-1}
        onKeyDown={keepFocusInside}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'card relative z-10 w-full outline-none overflow-hidden rounded-b-none sm:rounded-2xl shadow-[var(--shadow-pop)] animate-fade-in',
          sizes[size],
        )}
      >
        {(title || onClose) && (
          <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
            <div>
              {title && <h2 className="text-lg font-semibold text-ink">{title}</h2>}
              {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={requestClose}
                className="-mr-1.5 rounded-lg p-1.5 text-slate-500 max-sm:p-2.5 transition-colors duration-200 hover:bg-slate-100 hover:text-ink cursor-pointer"
                aria-label="Close dialog"
              >
                <X size={20} />
              </button>
            )}
          </div>
        )}
        <div
          className="max-h-[70vh] overflow-y-auto px-6 py-5"
          onInput={(e) => e.target.type !== 'search' && markDirty()}
          onClick={(e) => e.target.closest('[data-input]') && markDirty()}
        >
          {children}
        </div>
        {asking ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-t border-amber-200 bg-amber-50 px-6 py-4">
            <p className="text-sm font-medium text-amber-900">Close without saving? Your changes will be lost.</p>
            <div className="flex gap-3">
              <button type="button" onClick={onClose} className="btn-danger">Discard</button>
              <button type="button" onClick={keepEditing} className="btn-primary" autoFocus>Keep editing</button>
            </div>
          </div>
        ) : footer && <div className="flex justify-end gap-3 border-t border-line bg-slate-50/60 px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
