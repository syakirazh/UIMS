// In-memory counters; restarting the server clears them.
export interface RateLimiter {
  isLimitReached: (clientKey: string) => boolean
  reached: (clientKey: string) => boolean
  recordAttempt: (clientKey: string) => void
  add: (clientKey: string) => void
  undoAttempt: (clientKey: string) => void
  undo: (clientKey: string) => void
  clearAttempts: (clientKey: string) => boolean
  clear: (clientKey: string) => boolean
}

interface RateLimitWindow {
  attempts: number
  expiresAt: number
}

export function createRateLimiter({ max, minutes }: { max: number; minutes: number }): RateLimiter {
  const activeWindows = new Map<string, RateLimitWindow>()

  const getActiveWindow = (clientKey: string): RateLimitWindow | null => {
    const windowEntry = activeWindows.get(clientKey)
    return windowEntry && windowEntry.expiresAt > Date.now() ? windowEntry : null
  }

  const cleanupTimer = setInterval(() => {
    const now = Date.now()
    for (const [clientKey, windowEntry] of activeWindows) {
      if (windowEntry.expiresAt <= now) activeWindows.delete(clientKey)
    }
  }, 60_000)
  cleanupTimer.unref()

  const isLimitReached = (clientKey: string) => (getActiveWindow(clientKey)?.attempts || 0) >= max

  const recordAttempt = (clientKey: string) => {
    const windowEntry = getActiveWindow(clientKey)
    if (windowEntry) windowEntry.attempts += 1
    else activeWindows.set(clientKey, { attempts: 1, expiresAt: Date.now() + minutes * 60_000 })
  }

  const undoAttempt = (clientKey: string) => {
    const windowEntry = getActiveWindow(clientKey)
    if (windowEntry && windowEntry.attempts > 0) windowEntry.attempts -= 1
  }

  const clearAttempts = (clientKey: string) => activeWindows.delete(clientKey)

  return {
    isLimitReached,
    reached: isLimitReached,
    recordAttempt,
    add: recordAttempt,
    undoAttempt,
    undo: undoAttempt,
    clearAttempts,
    clear: clearAttempts,
  }
}

// Old name, still imported by existing callers
export const createLimit = createRateLimiter

// Groups IPv6 addresses from the same /64 subnet as a single visitor
export function visitorKey(ipAddress: string): string {
  if (!ipAddress.includes(':') || ipAddress.includes('.')) return ipAddress
  const [leadingGroups, trailingGroups] = ipAddress.split('::').map((segment) => segment.split(':').filter(Boolean))
  const zeroGroupCount = trailingGroups ? Math.max(0, 8 - leadingGroups.length - trailingGroups.length) : 0
  return `${[...leadingGroups, ...Array(zeroGroupCount).fill('0'), ...(trailingGroups || [])].slice(0, 4).join(':')}::/64`
}
