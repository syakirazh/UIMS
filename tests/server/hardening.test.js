// @vitest-environment node
// Protection against guessing, flooding and other websites
import { expect, it } from 'vitest'
import { onRequest } from '../../functions/api/[[path]].js'
import { visitorKey } from '../../server/limits.js'
import { hashToken } from '../../server/passwords.js'
import { PDF, startServer } from './start.js'

const KEY = 'the-shared-key'
const events = []
const server = startServer({ log: (event) => events.push(event) })
const published = startServer({ proxyKeyHash: hashToken(KEY), secure: true })

it('does not let many guesses at the same moment past the limit', async () => {
  const guesses = await Promise.all(Array.from({ length: 25 }, () => server.browser().login('aisyah', 'guess')))
  expect(guesses.filter((r) => /Wrong/.test(r.error))).toHaveLength(10)
  expect((await server.browser().login('aisyah')).error).toMatch(/Too many/)
})

it('limits guesses of the current password by someone who is signed in', async () => {
  const student = await server.signedIn('aisyah')
  for (let i = 0; i < 10; i += 1) expect((await student.run('changePassword', `guess-${i}`, 'another-one-7')).error).toMatch(/current password/)
  expect((await student.run('changePassword', 'uims2026', 'another-one-7')).error).toMatch(/Too many/)
  expect((await (await server.signedIn('farah')).run('changePassword', 'uims2026', 'another-one-7')).ok).toBe(true)
})

it('refuses a flood of requests', async () => {
  const { request } = server.browser()
  let last
  for (let i = 0; i < 61; i += 1) last = (await Promise.all(Array.from({ length: 100 }, () => request('/nothing')))).at(-1)
  expect(last.status).toBe(429)
}, 60_000)

const signUp = (changes) => server.browser().request('/register', { body: {
  name: 'New Student', email: 'newbie@student.usas.edu.my', password: 'long-enough-9',
  matrix_no: 'I26200900', course: 'BSc Computer Science', cgpa: '', ...changes,
} })

it('keeps answering others while sign-ups are refused or accepted', async () => {
  const busy = [
    ...Array.from({ length: 20 }, () => signUp({ matrix_no: 'I21200001' })), // already taken
    ...Array.from({ length: 4 }, (_, i) => signUp({ email: `new${i}@student.usas.edu.my`, matrix_no: `I2620091${i}` })),
  ]
  await new Promise((wait) => setTimeout(wait, 20))
  const started = performance.now()
  expect((await server.browser().request('/health')).ok).toBe(true)
  expect(performance.now() - started).toBeLessThan(800)
  const answers = await Promise.all(busy)
  expect(answers.filter((a) => a.result.ok)).toHaveLength(4)
  expect(answers.filter((a) => a.result.field === 'matrix_no')).toHaveLength(20)
})

it('does not count refused sign-ups against the network', async () => {
  for (let i = 0; i < 31; i += 1) await Promise.all(Array.from({ length: 10 }, () => signUp({ matrix_no: 'I21200001' })))
  expect((await signUp()).result.ok).toBe(true)
}, 30_000)

it('lets people on one campus network sign in although others there mistype', async () => {
  const people = ['farah', 'rahman', 'david', 'hafiz', 'danial', 'nurul', 'arjun', 'mei']
  for (let round = 0; round < 15; round += 1) await Promise.all(people.map((name) => server.browser().login(name, `typo-${round}`)))
  expect((await server.browser().login('aisyah')).ok).toBe(true)
}, 30_000)

it.each(['short77', 'password123', 'aaaaaaaa', 'i21200001'])('refuses the weak password %s', async (password) => {
  const admin = await server.signedIn('admin')
  const form = { name: 'Aisyah K', username: 'aisyah.k1', email: 'aisyah@student.usas.edu.my', matrix_no: 'I21200001', course: 'BSc Multimedia', cgpa: '3.9' }
  expect(await admin.run('updateAccount', 'u1', { ...form, password })).toMatchObject({ ok: false, field: 'password' })
})

it('ends the earlier session of a browser that signs in again', async () => {
  const browser = await server.signedIn('aisyah')
  const { cookie } = browser
  await browser.login('hafiz')
  expect((await server.browser().request('/state', { headers: { Cookie: cookie } })).userId).toBeNull()
})

it('keeps administrators signed in for a shorter time', async () => {
  const [admin, student] = [await server.signedIn('admin'), await server.signedIn('aisyah')]
  expect(admin.setCookie).toMatch(/Max-Age=43200;/)
  expect(student.setCookie).toMatch(/Max-Age=604800;/)
})

it('writes down sign-ins and administrator changes, without passwords or typed names', async () => {
  events.length = 0
  await server.browser().login('my-secret-typed-here', 'guess')
  const admin = await server.signedIn('admin')
  await admin.run('removeAccount', 'u13')
  expect(events.map((e) => [e.event, e.user, e.target])).toEqual([
    ['sign-in-refused', undefined, undefined], ['sign-in', 'u12', undefined], ['removeAccount', 'u12', 'u13'],
  ])
  expect(JSON.stringify(events)).not.toMatch(/secret|guess|uims2026/)
})

it('counts one IPv6 network as one visitor', () => {
  expect(visitorKey('2001:db8:1:2:aaaa::1')).toBe(visitorKey('2001:db8:1:2:bbbb:1:2:3'))
  expect(visitorKey('2001:db8:1:3::1')).not.toBe(visitorKey('2001:db8:1:2::1'))
  expect(visitorKey('2001:db8::1')).toBe('2001:db8:0:0::/64')
  expect(visitorKey('10.0.0.1')).toBe('10.0.0.1')
})

// The part that runs on Cloudflare, in front of the real server
const visit = (path, { headers, ...options } = {}) => onRequest({
  request: new Request(`https://uims.example${path}`, { headers: { 'X-UIMS': '1', 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.9', ...headers }, ...options }),
  env: { API_ORIGIN: published.url.replace(/\/api$/, ''), PROXY_KEY: KEY },
})
const signIn = (headers) => visit('/api/login', { method: 'POST', headers, body: JSON.stringify({ id: 'I23200041', password: 'uims2026' }) })

it('passes requests on, with a cookie only this website can set and strict headers', async () => {
  const response = await signIn({ Origin: 'https://uims.example' })
  expect((await response.json()).result.ok).toBe(true)
  const cookie = response.headers.get('set-cookie')
  expect(cookie).toMatch(/^__Host-uims_session=.*Path=\/;.*HttpOnly; Secure; SameSite=Strict$/)
  expect(response.headers.get('strict-transport-security')).toBeTruthy()
  expect(response.headers.get('content-security-policy')).toMatch(/default-src 'none'/)

  const signedIn = { Cookie: cookie.split(';')[0] }
  const upload = await visit('/api/resume?name=cv.pdf', { method: 'POST', body: PDF, headers: { ...signedIn, 'Content-Type': 'application/pdf' } })
  const { state } = await upload.json()
  const file = await visit(`/api/files/${state.data.students[0].resume.file_id}`, { headers: signedIn })
  expect(await file.text()).toBe(PDF)
  expect(file.headers.get('content-security-policy')).toBe("frame-ancestors 'self'")
})

it('refuses other websites, other methods and anything too large', async () => {
  expect((await signIn({ Origin: 'https://evil.example' })).status).toBe(403)
  expect((await visit('/api/state', { method: 'DELETE' })).status).toBe(405)
  expect((await visit('/api/login', { method: 'POST', body: '{}', headers: { 'Content-Length': '3000000' } })).status).toBe(413)
})

it('does not let a visitor choose their own address', async () => {
  const guess = (address) => visit('/api/login', { method: 'POST', headers: { 'X-Visitor-Address': address }, body: JSON.stringify({ id: 'I23200041', password: 'guess' }) })
  for (let i = 0; i < 10; i += 1) await guess(`10.1.1.${i}`)
  expect((await (await guess('10.1.1.99')).json()).result.error).toMatch(/Too many/)
})
