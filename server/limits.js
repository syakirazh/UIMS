// Slows down password guessing and mass sign-ups. Kept in memory: a restart clears it.
export function createLimit({ max, minutes }) {
  const counts = new Map()
  const current = (key) => {
    const entry = counts.get(key)
    return entry && entry.until > Date.now() ? entry : null
  }
  const timer = setInterval(() => {
    for (const [key, entry] of counts) if (entry.until <= Date.now()) counts.delete(key)
  }, 60_000)
  timer.unref()

  return {
    reached: (key) => (current(key)?.count || 0) >= max,
    add(key) {
      const entry = current(key)
      if (entry) entry.count += 1
      else counts.set(key, { count: 1, until: Date.now() + minutes * 60_000 })
    },
    undo(key) {
      const entry = current(key)
      if (entry) entry.count -= 1
    },
    clear: (key) => counts.delete(key),
  }
}

// One home or phone has a whole block of IPv6 addresses, so those count as one visitor
export function visitorKey(address) {
  if (!address.includes(':') || address.includes('.')) return address
  const [left, right] = address.split('::').map((part) => part.split(':').filter(Boolean))
  const missing = right ? Math.max(0, 8 - left.length - right.length) : 0
  return `${[...left, ...Array(missing).fill('0'), ...(right || [])].slice(0, 4).join(':')}::/64`
}
