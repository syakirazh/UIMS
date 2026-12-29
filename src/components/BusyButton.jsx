import { cn } from '../lib/helpers'
import { useBusy } from '../lib/useBusy'

// A button that waits for its action, so clicking twice doesn't send it twice.
// It stays focusable while waiting, so keyboard users keep their place.
export default function BusyButton({ onClick, className, ...props }) {
  const [run, busy] = useBusy(() => onClick())

  return (
    <button type="button" {...props} onClick={run} aria-busy={busy} aria-disabled={busy || undefined} className={cn(className, busy && 'cursor-progress opacity-60')} />
  )
}
