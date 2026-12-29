import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getDemoAccounts, getState, post, postResume } from '../lib/api'
import StatusPage from '@/components/ui/StatusPage'
import LoadingScreen from '@/components/ui/LoadingScreen'
import { useRealtimeEvents } from '../lib/useRealtimeEvents'
import { useAppView } from './useAppView'

const REFRESH_EVERY = 60_000

const NO_RECORDS = {
  users: [], students: [], staff: [], administrators: [], companies: [], applications: [],
  internships: [], studentReviews: [], supervisorComments: [], notifications: [],
  weeklyLogbooks: [], industryEvaluations: [], academicHistory: [],
}

// Before the first answer from the server there is nothing to show yet
function Waiting({ failed, onRetry }) {
  if (failed) return <StatusPage code="offline" onRetry={onRetry} />
  return <LoadingScreen />
}

// Runs UIMS with its server. The server checks every rule and sends back only what this person may see.
export default function ServerProvider({ Context, children }) {
  const [state, setState] = useState(null) // { userId, today, stats, data }
  const [failed, setFailed] = useState(false)
  // After logging out, the next person to log in should not land on the previous person's page
  const [loggedOut, setLoggedOut] = useState(false)
  const changes = useRef(0) // answers to older questions must not replace newer ones
  const [demoAccounts, setDemoAccounts] = useState([]) // only for someone signed in to a demo account
  const [lastRealtimeEvent, setLastRealtimeEvent] = useState(null)

  const load = useCallback(async () => {
    setFailed(false)
    const asked = changes.current
    const next = await getState()
    if (asked !== changes.current) return
    if (next) setState(next)
    else setFailed(true) // a page that is already open simply stays as it was
  }, [])

  // Load at the start, when the person comes back to this page, and once a minute while they look at it
  useEffect(() => {
    load()
    const refresh = () => { if (document.visibilityState === 'visible') load() }
    const timer = setInterval(refresh, REFRESH_EVERY)
    document.addEventListener('visibilitychange', refresh)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', refresh) }
  }, [load])

  // One SSE connection per tab: a push refreshes the records and raises a toast
  const userId = state?.userId
  const onRealtimeEvent = useCallback((payload: any) => {
    if (payload?.message) setLastRealtimeEvent({ message: payload.message, link: payload.link, at: Date.now() })
    load()
  }, [load])
  useRealtimeEvents(!!userId, onRealtimeEvent)

  // Asked again for each person who signs in
  useEffect(() => {
    setDemoAccounts([])
    if (!userId) return undefined
    let current = true
    getDemoAccounts().then((accounts) => { if (current) setDemoAccounts(accounts) })
    return () => { current = false }
  }, [userId])

  const change = useCallback(async (request) => {
    changes.current += 1
    const mine = changes.current
    const { result, state: next, status } = await request()
    if (next && mine === changes.current) setState(next)
    // Signed out meanwhile, for example after seven days or a new password
    if (status === 401) setState((s) => ({ ...s, userId: null, data: null }))
    return result
  }, [])

  const actions = useMemo(() => new Proxy({
    submitResume: (studentId, file) => change(() => postResume(file)),
  }, {
    get: (own, name) => own[name] || ((...args) => change(() => post(`/actions/${String(name)}`, { args }))),
  }), [change])

  const account = useMemo(() => ({
    login: (id, password) => change(() => post('/login', { id, password })),
    logout: async () => {
      setLoggedOut(true)
      return change(() => post('/logout', {}))
    },
    logoutAll: async () => {
      setLoggedOut(true)
      return change(() => post('/logout-all', {}))
    },
  }), [change])

  const view = useAppView(state?.data || NO_RECORDS, state?.userId)

  // "Switch role" exists only for demo accounts, and the server checks both accounts again
  const demo = useMemo(() => (demoAccounts.length ? {
    users: demoAccounts,
    switchTo: async (account) => {
      const result = await change(() => post('/demo-switch', { userId: account.user_id }))
      return result?.ok ? { ok: true, user: account } : result
    },
  } : null), [demoAccounts, change])

  if (!state) return <Waiting failed={failed} onRetry={load} />

  const value = { ...view, ...account, loggedOut, actions, demo, today: state.today, stats: state.stats, lastRealtimeEvent }
  return <Context.Provider value={value}>{children}</Context.Provider>
}
