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

it('changes a password once, however often the button is clicked', async () => {
  answers['/api/state'] = () => json(stateOf('u9'))
  let finish
  answers['/api/actions/changePassword'] = () => new Promise((resolve) => { finish = resolve })
  open('/app/profile')
  await user.click(await screen.findByRole('button', { name: 'Change password' }))
  await user.type(screen.getByLabelText(/^Current password/), 'intern-2030')
  await user.type(screen.getByLabelText(/^New password/), 'intern-2031')
  await user.type(screen.getByLabelText(/^Repeat new password/), 'intern-2031')
  await user.dblClick(screen.getByRole('button', { name: 'Save password' }))
  finish(json({ result: { ok: true }, state: stateOf('u9') }))
  expect(await screen.findByText('Password changed.')).toBeTruthy()
  expect(fetch.mock.calls.filter(([path]) => path.includes('changePassword')).length).toBe(1)
})

it.each([
  ['/app/companies', 'Register company', 'Register', 'saveCompany', 'criteria'],
  ['/app/users', 'Create staff', 'Create account', 'createStaffAccount', 'title'],
])('on %s, shows what the server refused in any box', async (path, opens, saves, action, field) => {
  answers['/api/state'] = () => json(stateOf('u12'))
  answers[`/api/actions/${action}`] = () => json({ result: { ok: false, error: 'At most 100 characters', field } })
  open(path)
  await user.click(await screen.findByRole('button', { name: opens }))
  const fill = async (label, text) => { const box = screen.queryByLabelText(label); if (box) await user.type(box, text) }
  await fill(/^Company name/, 'New Company')
  await fill(/^Field of work/, 'Robotics')
  await fill(/^Contact email/, 'hr@new.my')
  await fill(/^Full name/, 'Puan Lina')
  await fill(/^Email/, 'lina@usas.edu.my')
  await fill(/^Staff number/, '0101')
  await user.click(screen.getByRole('button', { name: saves }))
  expect(await screen.findByText('At most 100 characters')).toBeTruthy()
})

it('marks demo accounts for a real administrator, and never offers one to a real student', async () => {
  const demo = new Set(['u8', 'u13']) // Dr. Rahman and Hafiz
  const state = stateOf('u12')
  state.data = { ...state.data, users: state.data.users.map((u) => ({ ...u, is_demo: demo.has(u.user_id) })) }
  answers['/api/state'] = () => json(state)
  open('/app/users')
  const row = async (name) => (await screen.findByText(name)).closest('tr')
  expect((await row('Hafiz Bin Omar')).textContent).toMatch(/Demo/)
  expect((await row('Muhammad Danial Bin Zainal')).textContent).not.toMatch(/Demo/)
  const supervisors = () => [...screen.getByLabelText('Supervisor').options].map((o) => o.textContent).join()
  await user.click(screen.getByRole('button', { name: 'Assign supervisor for Muhammad Danial Bin Zainal' }))
  expect(supervisors()).toMatch(/Farah/)
  expect(supervisors()).not.toMatch(/Rahman/)
  await user.click(screen.getByRole('button', { name: 'Cancel' }))
  await user.click(screen.getByRole('button', { name: 'Assign supervisor for Hafiz Bin Omar' }))
  expect(supervisors()).toMatch(/Rahman/)
  expect(supervisors()).not.toMatch(/Farah/)
})

it('leaves demo students out of a real administrator\'s figures', async () => {
  const state = stateOf('u12')
  state.data = { ...state.data, users: state.data.users.map((u) => ({ ...u, is_demo: u.user_id === 'u1' })) } // Aisyah, on an internship
  answers['/api/state'] = () => json(state)
  open('/app')
  const card = (await screen.findByText('Internships', { selector: 'p' })).closest('a')
  expect(card.textContent).toMatch(/3.*1 ongoing · 2 completed/)
  expect(screen.queryByText('Aisyah Binti Karim')).toBeNull()
})

it('asks only for what changed since the last refresh', async () => {
  answers['/api/state'] = () => json({ ...stateOf('u9'), tag: 'first' })
  answers['/api/state?known=first'] = () => json({ unchanged: true })
  open('/app')
  await screen.findByText('Welcome, Ms. Farah')
  document.dispatchEvent(new Event('visibilitychange'))
  await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/state?known=first', expect.anything()))
  expect(screen.getByText('Welcome, Ms. Farah')).toBeTruthy()
  expect(screen.queryByText(/can't be reached/)).toBeNull()
})

it('keeps a change on screen when an older refresh answers later', async () => {
  answers['/api/state'] = () => json(stateOf('u9'))
  let finish, refresh
  answers['/api/actions/completeInternship'] = () => new Promise((resolve) => { finish = resolve })
  open('/app/students')
  await user.click((await screen.findAllByRole('button', { name: 'Complete' }))[0])
  await user.click(await screen.findByRole('button', { name: 'Complete internship' }))
  // The page asks for a refresh while the change is still under way
  answers['/api/state'] = () => new Promise((resolve) => { refresh = resolve })
  document.dispatchEvent(new Event('visibilitychange'))
  await waitFor(() => expect(refresh).toBeTruthy())
  const done = stateOf('u9')
  done.data = { ...done.data, internships: done.data.internships.map((i) => ({ ...i, status: 'completed' })) }
  finish(json({ result: { ok: true }, state: done }))
  await screen.findByText('Internship marked as completed.')
  expect(screen.queryByRole('button', { name: 'Complete' })).toBeNull()
  refresh(json(stateOf('u9')))
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(screen.queryByRole('button', { name: 'Complete' })).toBeNull()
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
