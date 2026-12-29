// Starts a real server on an empty port, with a throw-away PostgreSQL database holding the demo people
import { afterAll, beforeAll, beforeEach } from 'vitest'
import { createApp } from '../../server/app.js'
import { openDatabase } from '../../server/db.js'
import { addDemoRecords } from '../../server/demoRecords.js'
import { signInIdOf } from '../../shared/rules.js'
import { initialData } from '../../src/data/mockData.js'

// Tests name the demo people by username; they sign in with their matrix or staff number
export const idOf = (name) => {
  const user = initialData.users.find((u) => u.username === name)
  return user ? signInIdOf(initialData, user) : name
}

export const TODAY = '2026-06-03'
export const PDF = '%PDF-1.4 a small test file'
const TABLES = 'messages, audit_logs, academic_history, weekly_logbooks, industry_evaluations, sessions, resume_files, notifications, supervisor_comments, student_reviews, internships, applications, intake_sessions, companies, students, administrators, staff, users'

// Deterministic VC stand-in for tests: one active student and one inactive student
const testVcProvider = {
  async verifyAndFetchProfile({ matrixNumber, password }) {
    if (password === 'vc-pass-2026' && matrixNumber === 'I26200009') {
      return {
        authenticated: true,
        matrixNumber,
        fullName: 'Ali Bin Abu',
        programme: 'IJAZAH SARJANA MUDA SAINS KOMPUTER (KEPUJIAN)',
        status: 'AKTIF (MENDAFTAR)',
      }
    }
    if (password === 'vc-pass-2026' && matrixNumber === 'I26200010') {
      return { authenticated: false, inactive: true, error: 'Your Virtual Campus student status is not active.' }
    }
    return { authenticated: false, error: 'Invalid matrix number or VC password.' }
  },
}

export function startServer(options) {
  const server = {}
  let listener

  // To test on a real PostgreSQL, give the address of empty databases whose names end in 1, 2, 3 and 4, without the number
  const { TEST_DATABASE_URL: url, VITEST_POOL_ID: number } = process.env
  beforeAll(async () => { server.db = await openDatabase({ url: url && url + number }) }, 60_000)
  beforeEach(async () => {
    await server.db.query(`truncate ${TABLES}`)
    await addDemoRecords(server.db)
    listener?.close()
    await new Promise((ready) => { // a new app, so the attempt limits start again
      listener = createApp(server.db, { today: () => TODAY, vcProvider: testVcProvider, ...options }).listen(0, '127.0.0.1', ready)
    })
    server.url = `http://127.0.0.1:${listener.address().port}/api`
  })
  afterAll(async () => { listener?.close(); await server.db.close() })

  // One browser: remembers its cookie, like a real one
  server.browser = () => {
    const browser = { cookie: '' }
    browser.request = async (path, { body, method = body === undefined ? 'GET' : 'POST', headers } = {}) => {
      const response = await fetch(server.url + path, {
        method,
        headers: { 'Content-Type': 'application/json', 'X-UIMS': '1', Cookie: browser.cookie, ...headers },
        body: body === undefined || typeof body === 'string' ? body : JSON.stringify(body),
      })
      const cookie = response.headers.get('set-cookie')
      if (cookie) { browser.cookie = cookie.split(';')[0]; browser.setCookie = cookie }
      const text = await response.text()
      const json = response.headers.get('content-type')?.includes('json') ? JSON.parse(text) : null
      return { status: response.status, headers: response.headers, text, ...json }
    }
    browser.state = () => browser.request('/state')
    browser.login = async (name, password = 'uims2026') => (await browser.request('/login', { body: { id: idOf(name), password } })).result
    browser.run = async (name, ...args) => (await browser.request(`/actions/${name}`, { body: { args } })).result
    browser.upload = (content = PDF, name = 'My resume.pdf') =>
      browser.request(`/resume?name=${encodeURIComponent(name)}`, { body: content, headers: { 'Content-Type': 'application/pdf' } })
    return browser
  }
  server.signedIn = async (username) => {
    const browser = server.browser()
    if (!(await browser.login(username)).ok) throw new Error(`Could not sign in as ${username}`)
    return browser
  }
  return server
}
