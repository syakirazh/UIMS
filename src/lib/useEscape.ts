import { useEffect, useRef } from 'react'

// Closes an open menu on Escape and returns the keyboard to the button that opened it
export function useEscape(open, close) {
  const latest = useRef(close)
  latest.current = close

  useEffect(() => {
    if (!open) return undefined
    const opener = document.activeElement
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      latest.current()
      (opener as HTMLElement | null)?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])
}
