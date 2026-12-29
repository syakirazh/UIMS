// Talks to the UIMS server. Every answer to a change is { result: { ok, error?, field? }, state? }.
const NO_ANSWER = { result: { ok: false, error: 'Could not reach the server. Check your internet connection and try again.' } }

async function send(path, options) {
  try {
    const response = await fetch(`/api${path}`, { credentials: 'same-origin', ...options })
    const body = await response.json()
    if (body.result || response.ok) return { ...body, status: response.status }
  } catch { /* offline, or the answer was not from our server */ }
  return NO_ANSWER
}

export const post = (path, body) => send(path, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-UIMS': '1' },
  body: JSON.stringify(body ?? {}),
})

export const postResume = (file) => send(`/resume?name=${encodeURIComponent(file.name)}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/pdf', 'X-UIMS': '1' },
  body: file,
})

// The signed-in person and the records they may see, or null when the server can't be reached.
// `known` is the tag of the last answer: if nothing has changed since, this gives { unchanged: true }.
export async function getState(known) {
  const state = await send(known ? `/state?known=${encodeURIComponent(known)}` : '/state')
  return state.stats || state.unchanged ? state : null
}

// The demo accounts the signed-in person can switch to: none for a real account
export async function getDemoAccounts() {
  const { accounts } = await send('/demo-accounts')
  return Array.isArray(accounts) ? accounts : []
}

export const resumeUrl = (fileId) => `/api/files/${encodeURIComponent(fileId)}`
