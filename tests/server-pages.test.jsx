// The pages with the server switched on. The server itself is replaced by a stand-in here;
// tests/server/ checks the real one.
import { BrowserRouter } from 'react-router-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { publicStats } from '../shared/rules'
import { initialData } from '../src/data/mockData'
import { onRequest } from '../functions/api/[[path]]'

vi.mock('../src/lib/mode', () => ({ USE_SERVER: true }))
const { default: App } = await import('../src/App')
const { AppProvider } = await import('../src/context/AppContext')
const { ToastProvider } = await import('../src/components/Toast')

const user = userEvent.setup()
const stateOf = (userId) => ({
  userId, today: '2026-12-21', stats: publicStats(initialData), data: userId ? { ...initialData, notifications: [] } : null,
})
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

let answers // path -> what the stand-in server answers
beforeEach(() => {
  answers = { '/api/state': () => json(stateOf(null)) }
  vi.stubGlobal('fetch', vi.fn(async (path) => answers[path]()))
})
afterEach(() => vi.unstubAllGlobals())

function open(path) {
  window.history.replaceState(null, '', path)
  render(<BrowserRouter><AppProvider><ToastProvider><App /></ToastProvider></AppProvider></BrowserRouter>)
}
const signIn = async () => {
  await user.type(await screen.findByLabelText(/^Matrix or staff number/), '0002')
  await user.type(screen.getByLabelText(/^Password/), 'intern-2030')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

it('says so when the server cannot be reached, and tries again', async () => {
  answers['/api/state'] = () => { throw new TypeError('Failed to fetch') }
  open('/')
  const retry = await screen.findByRole('button', { name: 'Try again' })
  answers['/api/state'] = () => json(stateOf(null))
  await user.click(retry)
  expect(await screen.findByText(/Find the internship/)).toBeTruthy()
})

it('has no demo accounts, demo reset or role switcher', async () => {
  open('/login')
  await screen.findByText('Welcome back')
  expect(screen.queryByText(/demo/i)).toBeNull()
  answers['/api/login'] = () => json({ result: { ok: true }, state: stateOf('u9') })
  await signIn()
  expect(await screen.findByText('Welcome, Ms. Farah')).toBeTruthy()
  expect(screen.queryByText('Switch role')).toBeNull()
})

it('offers the role switcher to demo accounts only, and switches through the server', async () => {
  answers['/api/state'] = () => json(stateOf('u9'))
  answers['/api/demo-accounts'] = () => json({ accounts: [
    { user_id: 'u9', name: 'Ms. Farah Aziz', role: 'staff', note: 'Lecturer · 0002' },
    { user_id: 'u1', name: 'Aisyah Binti Karim', role: 'student', note: 'Student · I21200001' },
  ] })
  answers['/api/demo-switch'] = () => json({ result: { ok: true }, state: stateOf('u1') })
  open('/app')
  await user.click(await screen.findByRole('button', { name: /Switch role/ }))
  expect(screen.queryByText(/Reset demo data/)).toBeNull()
  await user.click(screen.getByRole('button', { name: /Aisyah Binti Karim/ }))
  expect(await screen.findByText('Welcome back, Aisyah')).toBeTruthy()
  const [, options] = fetch.mock.calls.find(([path]) => path === '/api/demo-switch')
  expect(JSON.parse(options.body)).toEqual({ userId: 'u1' })
})

it('shows why signing in failed', async () => {
  answers['/api/login'] = () => json({ result: { ok: false, error: 'Wrong matrix/staff number or password.' } })
  open('/login')
  await signIn()
  expect(await screen.findByText('Wrong matrix/staff number or password.')).toBeTruthy()
})

it('sends an action once, however often its button is clicked', async () => {
  answers['/api/state'] = () => json(stateOf('u9'))
  let finish
  answers['/api/actions/completeInternship'] = () => new Promise((resolve) => { finish = resolve })
  open('/app/students')
  await user.click((await screen.findAllByRole('button', { name: 'Complete' }))[0])
  const confirm = await screen.findByRole('button', { name: 'Complete internship' })
  await user.dblClick(confirm)
  await user.click(confirm)
  finish(json({ result: { ok: true }, state: stateOf('u9') }))
  expect(await screen.findByText('Internship marked as completed.')).toBeTruthy()
  expect(fetch.mock.calls.filter(([path]) => path.includes('completeInternship')).length).toBe(1)
})

it('goes to the sign-in page when the session has ended', async () => {
  answers['/api/state'] = () => json(stateOf('u9'))
  answers['/api/actions/completeInternship'] = () => json({ result: { ok: false, error: 'Please sign in again.' } }, 401)
  open('/app/students')
  await user.click((await screen.findAllByRole('button', { name: 'Complete' }))[0])
  await user.click(await screen.findByRole('button', { name: 'Complete internship' }))
  expect(await screen.findByText('Please sign in again.')).toBeTruthy()
  await waitFor(() => expect(window.location.pathname).toBe('/login'))
})

it('stays signed in when signing out could not reach the server', async () => {
  answers['/api/state'] = () => json(stateOf('u9'))
  answers['/api/logout'] = () => { throw new TypeError('Failed to fetch') }
  open('/app')
  await user.click(await screen.findByRole('button', { name: 'Log out' }))
  expect(await screen.findByText(/Could not reach the server/)).toBeTruthy()
  expect(window.location.pathname).toBe('/app')
})

// The part that runs on Cloudflare
const pass = (init) => onRequest({
  request: new Request('https://uims.test/api/login?a=1', init), env: { API_ORIGIN: 'https://server.test', PROXY_KEY: 'key' },
})

it('passes requests on with the shared key and the real visitor address', async () => {
  fetch.mockImplementation(async () => json({ ok: true }))
  await pass({ method: 'POST', body: 'hello', headers: { 'X-Proxy-Key': 'mine', 'X-Visitor-Address': '1.1.1.1', 'CF-Connecting-IP': '9.9.9.9' } })
  const [address, sent] = fetch.mock.calls[0]
  expect(address).toBe('https://server.test/api/login?a=1')
  expect(sent.headers.get('X-Proxy-Key')).toBe('key')
  expect(sent.headers.get('X-Visitor-Address')).toBe('9.9.9.9')
  expect(await new Response(sent.body).text()).toBe('hello')
})

it('answers clearly when the server is down', async () => {
  fetch.mockImplementation(async () => { throw new Error('down') })
  expect((await pass()).status).toBe(502)
})
