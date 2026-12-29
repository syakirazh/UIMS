import { useRef, useState, type ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/helpers'

export interface BusyButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  onClick?: () => unknown | Promise<unknown>
}

export default function BusyButton({ onClick, className, ...props }: BusyButtonProps) {
  const waiting = useRef(false)
  const [busy, setBusy] = useState(false)

  const run = async () => {
    if (waiting.current || !onClick) return
    waiting.current = true
    setBusy(true)
    try {
      await onClick()
    } finally {
      waiting.current = false
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      {...props}
      onClick={run}
      aria-busy={busy}
      aria-disabled={busy || undefined}
      className={cn(className, busy && 'cursor-progress opacity-60')}
    />
  )
}
