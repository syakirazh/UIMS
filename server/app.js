import express from 'express'
import { ROLES } from '../shared/constants.js'
import { withoutDemo } from '../shared/demo.js'
import { publicStats, runAction } from '../shared/rules.js'
import { MAX_RESUME_BYTES, uid } from '../shared/workflow.js'
import { createLimit, visitorKey } from './limits.js'
import { hashPassword, hashPasswordAsync, hashToken, matchesHash, matchesPassword, newToken, NO_PASSWORD, verifyPassword } from './passwords.js'
import { lockRecords, newestRecords, saveRecords } from './records.js'
import { checkRequest, Refused, registrationForm } from './requests.js'
import { mayOpenResume, viewFor } from './view.js'
import { touchesRealRecords } from './demo.js'

const SESSION_HOURS = 7 * 24
const ADMIN_SESSION_HOURS = 12 // administrators can see and change everything
const passwords = { store: hashPassword, matches: matchesPassword }
const PASSWORD_ACTIONS = new Set(['register', 'changePassword', 'createStudentAccount', 'createStaffAccount', 'updateAccount'])

// Today's date in Malaysia, wherever the server is
export const malaysianDate = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur' }).format(now)

// options: {
//   secure     true when the website uses https
//   proxyKeyHash   when set, only requests with the key it was made from are answered: those
//              from our Cloudflare website. The key itself is known only there.
//   today      gives the current date; tests replace it
//   log        receives security events: signing in, and what administrators change
// }
export function createApp(db, { secure = false, proxyKeyHash = '', today = malaysianDate, log = () => {} } = {}) {
  const app = express()
  const newest = newestRecords()
  const loadRecords = async (tx) => (await newest(tx)).records
  app.disable('x-powered-by')
  app.disable('etag')

  // A whole campus can share one address, so the limits per address are high
  const loginLimit = createLimit({ max: 10, minutes: 15 }) // wrong passwords, per person and address
  const addressLimit = createLimit({ max: 300, minutes: 15 }) // wrong passwords, per address
  const signUpLimit = createLimit({ max: 300, minutes: 60 }) // sign-ups that get as far as the password, per address
  const requestLimit = createLimit({ max: 6000, minutes: 1 }) // everything, per address: stops floods only

  // ---- Every request -------------------------------------------------------
  app.use('/api', (req, res, next) => {
    res.set({
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      ...(secure && { 'Strict-Transport-Security': 'max-age=31536000' }),
    })
    if (proxyKeyHash && !matchesHash(req.get('X-Proxy-Key') || '', proxyKeyHash)) return res.status(403).json({ error: 'Open UIMS through its website.' })
    // Other websites can't add this header, so they can't act for someone who is signed in
    if (req.method !== 'GET' && req.get('X-UIMS') !== '1') return res.status(403).json({ error: 'This request is not allowed.' })
    // Only our own website may tell us the visitor's address
    req.address = visitorKey((proxyKeyHash && req.get('X-Visitor-Address')) || req.socket.remoteAddress || '')
    if (requestLimit.reached(req.address)) return res.status(429).json({ result: { ok: false, error: 'Too many requests. Wait a minute, then try again.' } })
    requestLimit.add(req.address)
    next()
  })

  // ---- Sessions ------------------------------------------------------------
  // Browsers only accept a "__Host-" cookie from this exact website, over https
  const COOKIE = secure ? '__Host-uims_session' : 'uims_session'
  const cookieOptions = { httpOnly: true, sameSite: 'strict', secure, path: '/' }
  const readToken = (req) => (req.get('Cookie') || '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1)

  async function startSession(tx, req, res, { user_id, role }) {
    const token = newToken()
    const hours = role === ROLES.ADMIN ? ADMIN_SESSION_HOURS : SESSION_HOURS
    // The session this browser had before ends here
    await tx.query('delete from sessions where expires_at < now() or token_hash = $1', [hashToken(readToken(req) || '')])
    await tx.query('insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(hours => $3))', [hashToken(token), user_id, hours])
    return () => res.cookie(COOKIE, token, { ...cookieOptions, maxAge: hours * 3_600_000 })
  }

  async function signedInUserId(tx, req) {
    const token = readToken(req)
    if (!token) return null
    const [session] = await tx.query('select user_id from sessions where token_hash = $1 and expires_at > now()', [hashToken(token)])
    return session?.user_id || null
  }

  const stateFor = (data, user) => ({
    userId: user?.user_id || null, today: today(), stats: publicStats(withoutDemo(data)), data: user ? viewFor(data, user) : null,
  })

  // Loads the records, lets `work` change them, and saves the result in one step or not at all
  const change = (req, work) => db.transaction(async (tx) => {
    await lockRecords(tx)
    const data = await loadRecords(tx)
    const userId = await signedInUserId(tx, req)
    const user = data.users.find((u) => u.user_id === userId) || null
    const run = async (name, args, prepared = passwords) => {
      const unused = []
      const context = { userId, today: today(), passwords: prepared, discardFile: (id) => unused.push(id) }
      const { data: after, result } = runAction(data, context, name, args)
      // Demo accounts are open to visitors, so they never change real records. Throwing undoes the whole step.
      if (user?.is_demo && touchesRealRecords(data, after)) {
        throw new Refused('Demo accounts can only change demo records. This one is real, so nothing was done.', undefined, 403)
      }
      await saveRecords(tx, data, after)
      if (unused.length) await tx.query('delete from resume_files where file_id = any($1::text[])', [unused])
      return { result, after }
    }
    return work({ tx, data, user, run })
  })

  // Keeping or checking a password takes a third of a second of work. So that nobody can tie up the
  // server with requests that are refused anyway, the rules first try the request without it.
  // Only when they would accept it is that work done, away from the lock and alongside other requests.
  // Gives { passwords } to run the request with, or { refused } with the rules' answer.
  async function preparePasswords(data, user, name, args) {
    const isCurrent = name === 'changePassword' && await verifyPassword(String(args[0]), user.password)
    const typed = []
    const trial = { store: (text) => { typed.push(text); return 'not kept' }, matches: (text) => text === args[0] && isCurrent }
    const context = { userId: user?.user_id || null, today: today(), passwords: trial, discardFile: () => {} }
    const { result } = runAction(data, context, name, args)
    if (!result.ok) return { refused: result }
    const hashes = new Map(await Promise.all(typed.map(async (text) => [text, await hashPasswordAsync(text)])))
    return {
      passwords: {
        store: (text) => hashes.get(text) ?? hashPassword(text),
        matches: (text, stored) => (name === 'changePassword' && text === args[0] && stored === user.password ? isCurrent : matchesPassword(text, stored)),
      },
    }
  }

  const TOO_MANY = 'Too many attempts. Wait 15 minutes, then try again.'
  const mustBeSignedIn = (user) => { if (!user) throw new Refused('Please sign in again.', undefined, 401) }
  // Only these parts of a result go back: new accounts, for example, carry a password hash
  const answer = ({ ok, error, field, user }) => ({ ok, error, field, user: user && { name: user.name } })

  // ---- Routes --------------------------------------------------------------
  const json = express.json({ limit: '100kb' })

  app.get('/api/health', async (req, res) => {
    await db.query('select 1')
    res.json({ ok: true })
  })

  // Open pages ask this once a minute. `tag` stands for what they received: this person's records, as they
  // were at one version, on one day, from this run of the server. While it still fits, nothing is sent again.
  const thisRun = newToken()
  app.get('/api/state', async (req, res) => {
    const userId = await signedInUserId(db, req)
    const { records, version } = await newest(db)
    const tag = hashToken([thisRun, version, today(), userId].join(' '))
    if (req.query.known === tag) return res.json({ unchanged: true })
    res.json({ ...stateFor(records, records.users.find((u) => u.user_id === userId)), tag })
  })

  app.post('/api/login', json, async (req, res) => {
    // A matrix number (students), staff number (lecturers) or username (administrators only)
    const id = String(req.body?.id ?? '').trim().toLowerCase().slice(0, 200)
    const password = String(req.body?.password ?? '').slice(0, 200)
    const key = `${req.address} ${id}`
    if (loginLimit.reached(key) || addressLimit.reached(req.address)) {
      log({ event: 'sign-in-blocked', address: req.address })
      throw new Refused(TOO_MANY)
    }
    // Counted before checking, so many attempts at the same moment can't slip past the limit
    loginLimit.add(key)
    addressLimit.add(req.address)
    const [user] = await db.query(`select u.user_id, u.role, u.password from users u
      left join students s on s.user_id = u.user_id and u.role = 'student'
      left join staff st on st.user_id = u.user_id and u.role = 'staff'
      where lower(s.matrix_no) = $1 or st.staff_no = $1 or (u.role = 'administrator' and lower(u.username) = $1)
      order by u.seq limit 1`, [id])
    const right = await verifyPassword(password, user?.password || NO_PASSWORD)
    if (!user || !right) {
      // The typed name is left out: people sometimes type their password there
      log({ event: 'sign-in-refused', user: user?.user_id, address: req.address })
      throw new Refused('Wrong matrix/staff number or password.')
    }
    loginLimit.clear(key)
    addressLimit.undo(req.address)
    log({ event: 'sign-in', user: user.user_id, role: user.role, address: req.address })
    const setCookie = await startSession(db, req, res, user)
    const data = await loadRecords(db)
    setCookie()
    res.json({ result: { ok: true }, state: stateFor(data, data.users.find((u) => u.user_id === user.user_id)) })
  })

  // ---- Demo accounts -------------------------------------------------------
  // Someone signed in to a demo account may switch to another demo account without a password.
  // Real accounts get an empty list, can't switch, and can't be switched to.
  async function demoAccountsFor(userId) {
    if (!userId) return []
    const rows = await db.query(`select u.user_id, u.username, u.name, u.role, s.matrix_no, st.staff_no from users u
      left join students s on s.user_id = u.user_id and u.role = 'student'
      left join staff st on st.user_id = u.user_id and u.role = 'staff'
      where u.is_demo order by u.seq`)
    if (!rows.some((r) => r.user_id === userId)) return []
    const note = (r) => (r.role === ROLES.STUDENT ? `Student · ${r.matrix_no}` : r.role === ROLES.STAFF ? `Lecturer · ${r.staff_no}` : `Administrator · ${r.username}`)
    return rows.map((r) => ({ user_id: r.user_id, name: r.name, role: r.role, note: note(r) }))
  }

  app.get('/api/demo-accounts', async (req, res) => {
    res.json({ accounts: await demoAccountsFor(await signedInUserId(db, req)) })
  })

  app.post('/api/demo-switch', json, async (req, res) => {
    const userId = await signedInUserId(db, req)
    const target = (await demoAccountsFor(userId)).find((a) => a.user_id === String(req.body?.userId ?? ''))
    if (!target) throw new Refused('Only demo accounts can switch to another demo account.', undefined, 403)
    log({ event: 'demo-switch', user: userId, target: target.user_id, address: req.address })
    const setCookie = await startSession(db, req, res, target)
    const data = await loadRecords(db)
    setCookie()
    res.json({ result: { ok: true }, state: stateFor(data, data.users.find((u) => u.user_id === target.user_id)) })
  })

  app.post('/api/logout', async (req, res) => {
    const token = readToken(req)
    if (token) await db.query('delete from sessions where token_hash = $1', [hashToken(token)])
    res.clearCookie(COOKIE, cookieOptions)
    res.json({ result: { ok: true }, state: stateFor(await loadRecords(db), null) })
  })

  app.post('/api/register', json, async (req, res) => {
    if (signUpLimit.reached(req.address)) throw new Refused('Too many new accounts from your network. Try again in an hour.', 'username')
    const form = registrationForm(req.body)
    const prepared = await preparePasswords(await loadRecords(db), null, 'register', [form])
    if (prepared.refused) return res.json({ result: answer(prepared.refused) })
    signUpLimit.add(req.address)
    let created = false
    try {
      const { result, state, setCookie } = await change(req, async ({ tx, run }) => {
        const { result: account, after } = await run('register', [form], prepared.passwords)
        if (!account.ok) return { result: account }
        return { result: account, state: stateFor(after, account.user), setCookie: await startSession(tx, req, res, account.user) }
      })
      created = result.ok
      if (created) log({ event: 'account-created', user: result.user.user_id, address: req.address })
      setCookie?.()
      res.json({ result: answer(result), state })
    } finally {
      if (!created) signUpLimit.undo(req.address) // only new accounts count
    }
  })

  app.post('/api/actions/:name', json, async (req, res) => {
    const { name } = req.params
    let prepared = { passwords }
    if (PASSWORD_ACTIONS.has(name)) {
      const data = await loadRecords(db)
      const userId = await signedInUserId(db, req)
      const user = data.users.find((u) => u.user_id === userId)
      mustBeSignedIn(user)
      const guessKey = `current password of ${user.user_id}`
      if (name === 'changePassword' && loginLimit.reached(guessKey)) throw new Refused(TOO_MANY, 'current')
      prepared = await preparePasswords(data, user, name, checkRequest(name, req.body?.args, { data, user }))
      if (prepared.refused?.field === 'current') loginLimit.add(guessKey)
      if (prepared.refused) return res.json({ result: answer(prepared.refused) })
    }
    const reply = await change(req, async ({ tx, data, user, run }) => {
      mustBeSignedIn(user)
      const args = checkRequest(name, req.body?.args, { data, user })
      const { result, after } = await run(name, args, prepared.passwords)
      if (result.ok && (user.role === ROLES.ADMIN || name === 'changePassword')) {
        log({ event: name, user: user.user_id, target: typeof args[0] === 'string' && name !== 'changePassword' ? args[0] : undefined, address: req.address })
      }
      // A new password signs out every other browser of that account
      if (result.ok && name === 'changePassword') {
        await tx.query('delete from sessions where user_id = $1 and token_hash <> $2', [user.user_id, hashToken(readToken(req))])
      }
      if (result.ok && name === 'updateAccount' && args[1].password) await tx.query('delete from sessions where user_id = $1', [args[0]])
      return { result: answer(result), state: stateFor(after, after.users.find((u) => u.user_id === user.user_id)) }
    })
    res.json(reply)
  })

  // ---- Resumes -------------------------------------------------------------
  const pdf = express.raw({ type: 'application/pdf', limit: MAX_RESUME_BYTES })

  app.post('/api/resume', pdf, async (req, res) => {
    const file = req.body
    if (!Buffer.isBuffer(file) || !file.subarray(0, 5).equals(Buffer.from('%PDF-'))) throw new Refused('This file is not a PDF.')
    const file_name = String(req.query.name ?? '').replace(/[\u0000-\u001f\u007f/\\]/g, '').trim().slice(0, 200) || 'resume.pdf'
    const reply = await change(req, async ({ tx, data, user, run }) => {
      mustBeSignedIn(user)
      if (user.role !== ROLES.STUDENT) throw new Refused('Only students submit a resume.', undefined, 403)
      const { student_id } = data.students.find((s) => s.user_id === user.user_id)
      const file_id = uid('file')
      await tx.query('insert into resume_files (file_id, student_id, content) values ($1, $2, $3)', [file_id, student_id, file])
      const { result, after } = await run('submitResume', [student_id, { file_id, file_name, size: file.length }])
      return { result: answer(result), state: stateFor(after, user) }
    })
    res.json(reply)
  })

  app.get('/api/files/:id', async (req, res) => {
    const userId = await signedInUserId(db, req)
    const [file] = userId ? await db.query('select student_id, content from resume_files where file_id = $1', [req.params.id]) : []
    const data = file && await loadRecords(db)
    const user = data?.users.find((u) => u.user_id === userId)
    // The same answer whether the file is missing or private
    if (!user || !mayOpenResume(data, user, file.student_id)) return res.status(404).type('text').send('This file is not available.')
    const { resume } = data.students.find((s) => s.student_id === file.student_id)
    const name = [resume, resume?.approved_version].find((r) => r?.file_id === req.params.id)?.file_name || 'resume.pdf'
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Security-Policy': "frame-ancestors 'self'", // our own pages show it in a frame
      'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
    })
    res.send(Buffer.from(file.content))
  })

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }))

  // ---- Problems ------------------------------------------------------------
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)
    if (error instanceof Refused) {
      return res.status(error.status).json({ result: { ok: false, error: error.message, field: error.field } })
    }
    if (error.type === 'entity.too.large') return res.status(413).json({ result: { ok: false, error: 'This is too large. A resume must be under 1 MB.' } })
    if (error.status >= 400 && error.status < 500) return res.status(error.status).json({ result: { ok: false, error: 'This request is not valid.' } })
    console.error(new Date().toISOString(), req.method, req.path, error)
    res.status(500).json({ result: { ok: false, error: 'Something went wrong on the server. Nothing was saved. Try again.' } })
  })

  return app
}
