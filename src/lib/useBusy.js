import { useRef, useState } from 'react'

// Wraps something a button or form does, so it can't start again while it is still running.
// Gives [run, busy].
export function useBusy(work) {
  const waiting = useRef(false) // state alone would let a second click through before the next drawing
  const [busy, setBusy] = useState(false)

  const run = async (...args) => {
    if (waiting.current) return
    waiting.current = true
    setBusy(true)
    try { await work(...args) } finally {
      waiting.current = false
      setBusy(false)
    }
  }
  return [run, busy]
}
