'use client'

import { useEffect, useRef, useState } from 'react'

export interface RealtimeStatus {
  connected: boolean
  lastHeartbeat: string | null
}

// Subscribes to /api/events; the callback ref keeps the connection open when onNotification changes.
export function useRealtimeEvents(enabled = true, onNotification?: (payload: unknown) => void): RealtimeStatus {
  const [status, setStatus] = useState<RealtimeStatus>({
    connected: false,
    lastHeartbeat: null,
  })
  const callbackRef = useRef(onNotification)
  callbackRef.current = onNotification

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || typeof EventSource === 'undefined') return undefined

    const eventSource = new EventSource('/api/events')

    eventSource.addEventListener('connected', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data)
        setStatus({ connected: true, lastHeartbeat: data.timestamp ?? null })
      } catch {
        setStatus((prev) => ({ ...prev, connected: true }))
      }
    })

    eventSource.addEventListener('heartbeat', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data)
        setStatus({ connected: true, lastHeartbeat: data.timestamp ?? null })
      } catch {
        // Ignore malformed heartbeat
      }
    })

    eventSource.addEventListener('notification', (event) => {
      if (!callbackRef.current) return
      try {
        callbackRef.current(JSON.parse((event as MessageEvent).data))
      } catch {
        // Ignore malformed payload
      }
    })

    eventSource.addEventListener('typing', (event) => {
      try {
        const detail = JSON.parse((event as MessageEvent).data)
        window.dispatchEvent(new CustomEvent('uims:typing', { detail }))
      } catch {
        // Ignore malformed typing event
      }
    })

    eventSource.onerror = () => {
      setStatus((prev) => ({ ...prev, connected: false }))
    }

    return () => {
      eventSource.close()
    }
  }, [enabled])

  return status
}
