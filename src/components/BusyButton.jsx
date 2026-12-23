import { useRef, useState } from 'react'
import { cn } from '../lib/helpers'

// A button that waits for its action, so clicking twice doesn't send it twice.
// It stays focusable while waiting, so keyboard users keep their place.
export default function BusyButton({ onClick, className, ...props }) {
  const waiting = useRef(false)
  const [busy, setBusy] = useState(false)

  const run = async () => {
    if (waiting.current) return
    waiting.current = true
    setBusy(true)
    try { await onClick() } finally {
      waiting.current = false
      setBusy(false)
    }
  }

  return (
    <button type="button" {...props} onClick={run} aria-busy={busy} aria-disabled={busy || undefined} className={cn(className, busy && 'cursor-progress opacity-60')} />
  )
}
