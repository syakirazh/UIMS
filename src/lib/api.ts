// Talks to the UIMS server. Every answer to a change is { result: { ok, error?, field? }, state? }.
const NO_ANSWER = { result: { ok: false, error: 'Could not reach the server. Check your internet connection and try again.' } }

async function send(path: string, options?: RequestInit) {
  try {
    const response = await fetch(`/api${path}`, { credentials: 'same-origin', ...options })
    const body = await response.json()
    if (body.result || response.ok) return { ...body, status: response.status }
  } catch { /* offline, or the answer was not from our server */ }
  return NO_ANSWER
}

export const post = (path: string, body?: unknown) => send(path, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-UIMS': '1' },
  body: JSON.stringify(body ?? {}),
})

export const postResume = (file) => send(`/resume?name=${encodeURIComponent(file.name)}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/pdf', 'X-UIMS': '1' },
  body: file,
})

// The signed-in person and the records they may see, or null when the server can't be reached
export async function getState() {
  const state = await send('/state')
  return state.stats ? state : null
}

export const getDemoAccounts = async () => {
  const { accounts } = await send('/demo-accounts')
  return Array.isArray(accounts) ? accounts : []
}

export interface SessionDevice {
  id: string
  userAgent: string
  clientIp: string
  createdAt: string
  lastActiveAt: string
  expiresAt: string
  current: boolean
}

export async function getSessions(): Promise<{ ok: boolean; sessions: SessionDevice[]; error?: string }> {
  const res = await send('/sessions')
  if (Array.isArray(res.sessions)) return { ok: true, sessions: res.sessions }
  return { ok: false, sessions: [], error: res.result?.error }
}

export const revokeSession = (id: string) => post('/sessions/revoke', { id })
export const revokeOtherSessions = () => post('/sessions/revoke-others')

export interface ChatThread {
  student_user_id: string
  name: string
  matrix_no: string
  course: string
  last_message: string
  last_message_at: string | null
  unread_count: number
  online?: boolean
}

export interface ChatMessage {
  message_id: string
  student_user_id: string
  sender_user_id: string
  sender_name: string
  sender_role: string
  body: string
  read_at: string | null
  created_at: string
}

export interface ChatContact {
  user_id: string
  name: string
  role: string
  subtitle: string
  online?: boolean
}

export async function getMessages(params?: { studentUserId?: string; peerUserId?: string }): Promise<{
  ok: boolean
  coordinator: { user_id: string; name: string; online?: boolean; role?: string; subtitle?: string }
  contacts: ChatContact[]
  selectedStudentId?: string
  selectedPeerId?: string
  threads: ChatThread[]
  messages: ChatMessage[]
  error?: string
}> {
  const sp = new URLSearchParams()
  if (params?.studentUserId) sp.set('studentUserId', params.studentUserId)
  if (params?.peerUserId) sp.set('peerUserId', params.peerUserId)
  const qs = sp.toString() ? `?${sp.toString()}` : ''
  const res = await send(`/messages${qs}`)
  if (res.result?.ok) {
    return {
      ok: true,
      coordinator: res.coordinator || { user_id: '', name: 'Coordinator' },
      contacts: Array.isArray(res.contacts) ? res.contacts : [],
      selectedStudentId: res.selectedStudentId,
      selectedPeerId: res.selectedPeerId,
      threads: Array.isArray(res.threads) ? res.threads : [],
      messages: Array.isArray(res.messages) ? res.messages : [],
    }
  }
  return {
    ok: false,
    coordinator: { user_id: '', name: 'Coordinator' },
    contacts: [],
    threads: [],
    messages: [],
    error: res.result?.error,
  }
}

export const sendChatMessage = (body: string, opts?: { studentUserId?: string; peerUserId?: string }) =>
  post('/messages', { body, ...opts })

export const markChatRead = (opts?: { studentUserId?: string; peerUserId?: string }) =>
  post('/messages/read', opts || {})

export const sendTypingStatus = (opts: { typing: boolean; studentUserId?: string; peerUserId?: string }) =>
  post('/messages/typing', opts)

export interface IntakeSession {
  session_id: string
  label: string
  start_date: string
  end_date: string
  is_active: boolean
  created_at?: string
}

export async function getIntakeSessions(): Promise<{ ok: boolean; sessions: IntakeSession[] }> {
  const res = await send('/intake-sessions')
  if (Array.isArray(res.sessions)) return { ok: true, sessions: res.sessions }
  return { ok: false, sessions: [] }
}

export const createIntakeSession = (payload: { label: string; start_date: string; end_date: string; is_active?: boolean }) =>
  post('/intake-sessions', payload)

export const activateIntakeSession = (sessionId: string) =>
  post('/intake-sessions/activate', { sessionId })

export const resumeUrl = (fileId) => `/api/files/${encodeURIComponent(fileId)}`
