import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getDemoAccounts, getState, post, postResume } from '../lib/api'
import { Spinner } from '../components/ui'
import { useAppView } from './useAppView'

const REFRESH_EVERY = 60_000

const NO_RECORDS = {
  users: [], students: [], staff: [], administrators: [], companies: [], applications: [],
  internships: [], studentReviews: [], supervisorComments: [], notifications: [],
}

// Before the first answer from the server there is nothing to show yet
function Waiting({ failed, onRetry }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      {failed ? (
        <div role="alert" className="card max-w-md p-6 text-center">
          <h1 className="text-xl font-bold text-ink">UIMS can't be reached</h1>
          <p className="mt-2 text-sm text-muted">Check your internet connection, then try again.</p>
          <button type="button" onClick={onRetry} className="btn-primary mt-5">Try again</button>
        </div>
      ) : (
        <p role="status" className="flex items-center gap-2.5 text-sm font-medium text-muted"><Spinner /> Loading…</p>
      )}
    </div>
  )
}

// Runs UIMS with its server. The server checks every rule and sends back only what this person may see.
export default function ServerProvider({ Context, children }) {
  const [state, setState] = useState(null) // { userId, today, stats, data }
  const [failed, setFailed] = useState(false)
  // After logging out, the next person to log in should not land on the previous person's page
  const [loggedOut, setLoggedOut] = useState(false)
  const changes = useRef({ started: 0, answered: 0 }) // answers to older questions must not replace newer ones
  const tag = useRef() // of the records on screen; none after a change, so the next refresh fetches them all
  const [demoAccounts, setDemoAccounts] = useState([]) // only for someone signed in to a demo account

  const show = useCallback((next) => {
    tag.current = next.tag
    setState(next)
  }, [])

  const load = useCallback(async () => {
    setFailed(false)
    const { started, answered } = changes.current
    const next = await getState(tag.current)
    // A change made meanwhile may be missing from this answer
    if (started !== changes.current.started || answered !== changes.current.answered || next?.unchanged) return
    if (next) show(next)
    else setFailed(true) // a page that is already open simply stays as it was
  }, [show])

  // Load at the start, when the person comes back to this page, and once a minute while they look at it
  useEffect(() => {
    load()
    const refresh = () => { if (document.visibilityState === 'visible') load() }
    const timer = setInterval(refresh, REFRESH_EVERY)
    document.addEventListener('visibilitychange', refresh)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', refresh) }
  }, [load])

  // Asked again for each person who signs in
  const userId = state?.userId
  useEffect(() => {
    setDemoAccounts([])
    if (!userId) return undefined
    let current = true
    getDemoAccounts().then((accounts) => { if (current) setDemoAccounts(accounts) })
    return () => { current = false }
  }, [userId])

  const change = useCallback(async (request) => {
    changes.current.started += 1
    const mine = changes.current.started
    const { result, state: next, status } = await request()
    changes.current.answered += 1
    if (next && mine === changes.current.started) show(next)
    // Signed out meanwhile, for example after seven days or a new password
    if (status === 401) {
      tag.current = undefined
      setState((s) => ({ ...s, userId: null, data: null }))
    }
    return result
  }, [show])

  const actions = useMemo(() => new Proxy({
    submitResume: (studentId, file) => change(() => postResume(file)),
  }, {
    get: (own, name) => own[name] || ((...args) => change(() => post(`/actions/${name}`, { args }))),
  }), [change])

  const account = useMemo(() => ({
    login: (id, password) => change(() => post('/login', { id, password })),
    register: (form) => change(() => post('/register', form)),
    logout: async () => {
      setLoggedOut(true)
      return change(() => post('/logout'))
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

  const value = { ...view, ...account, loggedOut, actions, demo, today: state.today, stats: state.stats }
  return <Context.Provider value={value}>{children}</Context.Provider>
}
