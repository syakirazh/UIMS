import express from 'express'
import type { Request, Response, NextFunction } from 'express'
import { ROLES } from '../shared/constants.js'
import { publicStats, runAction } from '../shared/rules.js'
import { isMatrixNo, MAX_RESUME_BYTES, uid } from '../shared/workflow.js'
import { createLimit, visitorKey } from './rateLimiter.js'
import { hashPassword, hashPasswordAsync, hashToken, isVcManagedPassword, matchesHash, matchesPassword, newToken, NO_MATCH_PASSWORD, NO_PASSWORD, verifyPassword } from './passwords.js'
import { loadRecords, lockRecords, saveRecords } from './records.js'
import { checkRequest, Refused } from './requests.js'
import { mayOpenResume, viewFor } from './view.js'
import { touchesRealRecords, withoutDemoCompanies } from './demo.js'
import { recordAuditLog, revokeAllUserSessions, isSessionIdleExpired } from './auditLogger.js'
import { sendEmailNotification, type EmailNotificationPayload } from './notifications/emailDispatcher.js'
import { authenticateWithVc, createVcHttpProvider, mapVcProgrammeToCourse, type VcProvider } from './vcAuth.js'
import { fetchVcExamSlipIndex, fetchVcSlipResult } from './vcSlip.js'
import { formatAcademicSemesterLabel, type ExamSlipSummary } from './parsers/examSlipParser.js'
import { loadAcademicHistory, markResultsChecked, saveAcademicResults } from './academicHistory.js'
import type { Database, DbClient } from './db.js'

const SESSION_HOURS = 7 * 24
const ADMIN_SESSION_HOURS = 12 // administrators can see and change everything
const SESSION_IDLE_MINUTES = Number(process.env.SESSION_IDLE_MINUTES || 60)
const ADMIN_IDLE_MINUTES = Number(process.env.ADMIN_SESSION_IDLE_MINUTES || 30)
const RESULTS_REFRESH_MS = 24 * 60 * 60 * 1000
const RESULTS_CONCURRENCY = 2
const APP_ORIGIN = process.env.APP_ORIGIN || ''

const passwords = { store: hashPassword, matches: matchesPassword }
const PASSWORD_ACTIONS = new Set(['changePassword', 'createStudentAccount', 'createStaffAccount', 'updateAccount'])

const EMAIL_CATEGORY: Record<string, EmailNotificationPayload['category']> = {
  applyToCompany: 'application_status',
  withdrawApplication: 'application_status',
  markUnderReview: 'application_status',
  rejectApplication: 'application_status',
  cancelPlacement: 'application_status',
  assignToCompany: 'placement_confirmed',
  startInternship: 'placement_confirmed',
  completeInternship: 'placement_confirmed',
  submitLogbook: 'placement_confirmed',
  submitResume: 'resume_review',
  reviewResume: 'resume_review',
  saveReview: 'evaluation_recorded',
  saveEvaluation: 'evaluation_recorded',
  saveIndustryEvaluation: 'evaluation_recorded',
  reviewLogbook: 'evaluation_recorded',
  createStaffAccount: 'account',
  updateAccount: 'account',
}
const EMAIL_SUBJECT: Record<EmailNotificationPayload['category'], string> = {
  application_status: 'UIMS: application update',
  resume_review: 'UIMS: resume update',
  placement_confirmed: 'UIMS: placement update',
  evaluation_recorded: 'UIMS: evaluation update',
  account: 'UIMS: account update',
}

interface PasswordTools {
  store(text: string): string
  matches(text: string, stored: string): boolean
}

export interface AppOptions {
  secure?: boolean
  proxyKeyHash?: string
  today?: () => string
  log?: (event: unknown) => void
  vcProvider?: VcProvider
  fetchImpl?: typeof fetch
}

// Today's date in Malaysia, wherever the server is
export const malaysianDate = (now = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur' }).format(now)

const addressOf = (req: Request): string => String((req as any).address || '')

export function createApp(db: Database, options: AppOptions = {}) {
  const { secure = false, proxyKeyHash = '', today = malaysianDate, log = () => {} } = options
  const fetchImpl = options.fetchImpl ?? fetch
  const vcProvider = options.vcProvider ?? createVcHttpProvider(options.fetchImpl ? { fetchImpl } : {})
  const app = express()
  app.disable('x-powered-by')
  app.disable('etag')

  // A whole campus can share one address, so the limits per address are high
  const loginLimit = createLimit({ max: 10, minutes: 15 }) // wrong passwords, per person and address
  const addressLimit = createLimit({ max: 300, minutes: 15 }) // wrong passwords, per address
  const requestLimit = createLimit({ max: 6000, minutes: 1 }) // everything, per address: stops floods only
  const typingLimit = createLimit({ max: 30, minutes: 1 }) // typing SSE events per signed-in user

  const audit = (entry: {
    actorUserId?: string | null
    action: string
    targetType: string
    targetId?: string | null
    summary?: string
    clientIp?: string | null
  }) => {
    void recordAuditLog(db, {
      actorUserId: entry.actorUserId ?? null,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId ?? null,
      summary: entry.summary ?? '',
      clientIp: entry.clientIp ?? null,
    }).catch((error: unknown) => log({ event: 'audit-log-failed', error: String((error as Error)?.message ?? error).slice(0, 200) }))
  }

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
    if (!['GET', 'HEAD'].includes(req.method) && req.get('X-UIMS') !== '1') return res.status(403).json({ error: 'This request is not allowed.' })
    // Only our own website may tell us the visitor's address
    const address = visitorKey((proxyKeyHash && req.get('X-Visitor-Address')) || req.socket.remoteAddress || '')
    ;(req as any).address = address
    if (requestLimit.reached(address)) return res.status(429).json({ result: { ok: false, error: 'Too many requests. Wait a minute, then try again.' } })
    requestLimit.add(address)
    next()
  })

  // Browsers only accept a "__Host-" cookie from this exact website, over https
  const COOKIE = secure ? '__Host-uims_session' : 'uims_session'
  const cookieOptions = { httpOnly: true, sameSite: 'strict' as const, secure, path: '/' }
  const readToken = (req: Request): string | undefined =>
    (req.get('Cookie') || '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1)

  async function startSession(tx: DbClient, req: Request, res: Response, { user_id, role }: { user_id: string; role: string }) {
    const token = newToken()
    const hours = role === ROLES.ADMIN ? ADMIN_SESSION_HOURS : SESSION_HOURS
    const userAgent = String(req.get('User-Agent') || '').slice(0, 255)
    const clientIp = addressOf(req).slice(0, 64)
    // The session this browser had before ends here
    await tx.query('delete from sessions where expires_at < now() or token_hash = $1', [hashToken(readToken(req) || '')])
    await tx.query(
      'insert into sessions (token_hash, user_id, expires_at, user_agent, client_ip) values ($1, $2, now() + make_interval(hours => $3), $4, $5)',
      [hashToken(token), user_id, hours, userAgent, clientIp],
    )
    return () => res.cookie(COOKIE, token, { ...cookieOptions, maxAge: hours * 3_600_000 })
  }

  async function signedInUserId(tx: DbClient, req: Request): Promise<string | null> {
    const token = readToken(req)
    if (!token) return null
    const hash = hashToken(token)
    const [session] = await tx.query(
      `select s.user_id, s.last_active_at, u.role from sessions s join users u on u.user_id = s.user_id
       where s.token_hash = $1 and s.expires_at > now()`,
      [hash],
    )
    if (!session) return null
    const idleLimit = session.role === ROLES.ADMIN ? ADMIN_IDLE_MINUTES : SESSION_IDLE_MINUTES
    if (idleLimit > 0 && isSessionIdleExpired(session.last_active_at, idleLimit)) {
      await tx.query('delete from sessions where token_hash = $1', [hash])
      return null
    }
    if (Date.now() - new Date(session.last_active_at).getTime() > 60_000) {
      await tx.query('update sessions set last_active_at = now() where token_hash = $1', [hash])
    }
    return session.user_id
  }

  // Server-sent events: sends a notification toast to signed-in browsers of that user
  const sseClients = new Map<string, Set<Response>>()
  const broadcastEventToUser = (userId: string, eventName: string, payload: unknown) => {
    const set = sseClients.get(userId)
    if (!set?.size) return
    const chunk = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`
    for (const client of set) {
      try { client.write(chunk) } catch { /* client already closing */ }
    }
  }
  const broadcastToUser = (userId: string, payload: { message: string; link?: string }) =>
    broadcastEventToUser(userId, 'notification', payload)
  // A browser whose session was revoked must stop hearing live events at once
  const closeEventsForUser = (userId: string) => {
    const set = sseClients.get(userId)
    if (!set) return
    for (const client of set) { try { client.end() } catch { /* already closed */ } }
    sseClients.delete(userId)
  }

  const MAX_SSE_PER_USER = 8
  app.get('/api/events', async (req, res) => {
    const userId = await signedInUserId(db, req)
    if (!userId) return res.status(401).json({ error: 'Please sign in.' })
    const existingSet = sseClients.get(userId)
    if (existingSet && existingSet.size >= MAX_SSE_PER_USER) {
      return res.status(429).json({ result: { ok: false, error: 'Too many open live connections.' } })
    }
    res.status(200)
    res.set({
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    })
    res.flushHeaders?.()
    res.write(`event: connected\ndata: ${JSON.stringify({ timestamp: new Date().toISOString() })}\n\n`)
    let set = sseClients.get(userId)
    if (!set) { set = new Set(); sseClients.set(userId, set) }
    set.add(res)
    const heartbeat = setInterval(() => {
      try { res.write(`event: heartbeat\ndata: ${JSON.stringify({ timestamp: new Date().toISOString() })}\n\n`) } catch { /* closed */ }
    }, 25_000)
    heartbeat.unref?.()
    const cleanup = () => {
      clearInterval(heartbeat)
      const current = sseClients.get(userId)
      current?.delete(res)
      if (current && current.size === 0) sseClients.delete(userId)
    }
    req.on('close', cleanup)
    res.on('error', cleanup)
  })

  const loadAll = async (tx: DbClient) => {
    const data: any = await loadRecords(tx)
    data.academicHistory = await loadAcademicHistory(tx)
    return data
  }

  const stateFor = (data: any, user: any) => ({
    userId: user?.user_id || null,
    today: today(),
    stats: publicStats(withoutDemoCompanies(data)),
    data: user ? viewFor(data, user) : null,
  })

  // Loads the records, lets `work` change them, and saves the result in one step or not at all
  const change = async (req: Request, work: (ctx: any) => Promise<any>, actionName = '') => {
    const createdNotes: any[] = []
    let latestAfter: any = null
    const result = await db.transaction(async (tx) => {
      await lockRecords(tx)
      const data = await loadAll(tx)
      const beforeNoteIds = new Set((data.notifications || []).map((n: any) => n.notification_id))
      const userId = await signedInUserId(tx, req)
      const user = data.users.find((u: any) => u.user_id === userId) || null
      const run = async (name: string, args: any[], prepared: PasswordTools = passwords) => {
        const unused: string[] = []
        const context = { userId, today: today(), passwords: prepared, discardFile: (id: string) => unused.push(id) }
        const { data: after, result: outcome } = runAction(data, context, name, args)
        // Demo accounts are open to visitors, so they never change real records. Throwing undoes the whole step.
        if (user?.is_demo && touchesRealRecords(data, after)) {
          throw new Refused('Demo accounts can only change demo records. This one is real, so nothing was done.', undefined, 403)
        }
        await saveRecords(tx, data, after)
        if (unused.length) await tx.query('delete from resume_files where file_id = any($1::text[])', [unused])
        createdNotes.push(...(after.notifications || []).filter((n: any) => !beforeNoteIds.has(n.notification_id)))
        latestAfter = after
        return { result: outcome, after }
      }
      return work({ tx, data, user, run })
    })
    dispatchNewNotifications(createdNotes, latestAfter, actionName)
    return result
  }

  const dispatchNewNotifications = (notes: any[], after: any, actionName: string) => {
    if (!notes.length || !after) return
    const usersById = new Map<string, any>((after.users || []).map((u: any) => [u.user_id, u]))
    for (const note of notes) {
      const recipient = usersById.get(note.user_id)
      if (!recipient) continue
      broadcastToUser(note.user_id, { message: note.text, link: note.link })
      if (recipient.is_demo || !recipient.email) continue
      const category = EMAIL_CATEGORY[actionName] || 'application_status'
      void sendEmailNotification({
        to: recipient.email,
        subject: EMAIL_SUBJECT[category],
        bodyText: `${note.text}\n\nOpen UIMS: ${APP_ORIGIN}${note.link}`,
        category,
      }).catch((error: unknown) => log({ event: 'email-failed', error: String((error as Error)?.message ?? error).slice(0, 200) }))
    }
  }

  // Hashing a password takes a third of a second, so the rules first check the request without it.
  // Accepted requests hash off the lock; returns { passwords } or the rules' { refused } answer.
  async function preparePasswords(data: any, user: any, name: string, args: any[]): Promise<{ passwords: PasswordTools; refused?: undefined } | { refused: any; passwords?: undefined }> {
    const isCurrent = name === 'changePassword' && await verifyPassword(String(args[0]), user.password)
    const typed: string[] = []
    const trial: PasswordTools = { store: (text) => { typed.push(text); return 'not kept' }, matches: (text) => text === args[0] && isCurrent }
    const context = { userId: user?.user_id || null, today: today(), passwords: trial, discardFile: () => {} }
    const { result } = runAction(data, context, name, args)
    if (!result.ok) return { refused: result }
    const hashes = new Map<string, string>(
      await Promise.all(typed.map(async (text): Promise<[string, string]> => [text, await hashPasswordAsync(text)])),
    )
    return {
      passwords: {
        store: (text) => hashes.get(text) ?? hashPassword(text),
        matches: (text, stored) => (name === 'changePassword' && text === args[0] && stored === user.password ? isCurrent : matchesPassword(text, stored)),
      },
    }
  }

  // Background exam slip refresh after a student signs in through Virtual Campus
  const resultsQueue: Array<{ studentId: string; cookie: string }> = []
  const resultsQueued = new Set<string>()
  let resultsActive = 0

  const pumpResults = () => {
    while (resultsActive < RESULTS_CONCURRENCY && resultsQueue.length) {
      const job = resultsQueue.shift()!
      resultsActive++
      void refreshStudentResults(job)
        .catch((error: unknown) => log({ event: 'results-refresh-failed', student: job.studentId, error: String((error as Error)?.message ?? error).slice(0, 200) }))
        .finally(() => { resultsActive--; resultsQueued.delete(job.studentId); pumpResults() })
    }
  }

  const scheduleResultsRefresh = (studentId: string, cookie?: string) => {
    if (!studentId || !cookie || resultsQueued.has(studentId)) return
    resultsQueued.add(studentId)
    resultsQueue.push({ studentId, cookie })
    pumpResults()
  }

  async function refreshStudentResults({ studentId, cookie }: { studentId: string; cookie: string }) {
    const startedAt = Date.now()
    log({ event: 'results-refresh-started', student: studentId })
    const [row] = await db.query('select results_checked_at from students where student_id = $1', [studentId])
    if (!row) return
    const index = await fetchVcExamSlipIndex(cookie, { fetchImpl })
    const slips: ExamSlipSummary[] = [...index.slips].sort((a, b) => b.semesterNumber - a.semesterNumber)
    log({ event: 'results-refresh-index', student: studentId, count: slips.length, ms: Date.now() - startedAt })
    const existing = await db.query('select semester_label from academic_history where student_id = $1', [studentId])
    const have = new Set(existing.map((r: any) => r.semester_label))
    const missing = slips.filter((slip) => !have.has(formatAcademicSemesterLabel(slip.academicSession, slip.semesterNumber)))
    const checkedRecently = !!row.results_checked_at && Date.now() - new Date(row.results_checked_at).getTime() < RESULTS_REFRESH_MS

    const targets: ExamSlipSummary[] = missing.length
      ? missing
      : (!checkedRecently && slips[0] ? [slips[0]] : [])
    if (!targets.length) {
      if (!slips.length && !checkedRecently) await markResultsChecked(db, studentId)
      log({ event: 'results-refresh-empty', student: studentId, ms: Date.now() - startedAt })
      return
    }

    const userRow = (await db.query('select user_id from students where student_id = $1', [studentId]))[0]
    let savedCount = 0
    for (const target of targets) {
      let diagReason = 'unknown'
      const result = await fetchVcSlipResult(cookie, target, { fetchImpl, onDiag: (reason) => { diagReason = reason } })
      if (!result) {
        log({ event: 'results-refresh-no-score', student: studentId, printId: target.printId, reason: diagReason, ms: Date.now() - startedAt })
        continue
      }
      const latest = slips[0] && target.semesterNumber === slips[0].semesterNumber
      await saveAcademicResults(db, studentId, [result], latest ? result.cgpa : undefined)
      savedCount++
      log({ event: 'results-refresh-saved', student: studentId, semester: result.semesterLabel, ms: Date.now() - startedAt })
      if (userRow?.user_id) {
        broadcastToUser(userRow.user_id, {
          message: `Exam results synced: ${result.semesterLabel}`,
          link: '/app/profile',
        })
      }
    }
    await markResultsChecked(db, studentId)
    log({ event: 'results-refresh-done', student: studentId, saved: savedCount, ms: Date.now() - startedAt })
  }

  const TOO_MANY = 'Too many attempts. Wait 15 minutes, then try again.'
  const mustBeSignedIn = (user: any) => { if (!user) throw new Refused('Please sign in again.', undefined, 401) }
  // Only these parts of a result go back: new accounts, for example, carry a password hash
  const answer = ({ ok, error, field, user }: any) => ({ ok, error, field, user: user && { name: user.name } })

  const json = express.json({ limit: '100kb' })

  app.get('/api/health', async (req, res) => {
    await db.query('select 1')
    res.json({ ok: true })
  })

  app.get('/api/state', async (req, res) => {
    const userId = await signedInUserId(db, req)
    const data = await loadAll(db)
    res.json(stateFor(data, data.users.find((u: any) => u.user_id === userId)))
  })

  app.post('/api/login', json, async (req, res) => {
    // A matrix number (students), staff number (lecturers) or username (administrators only)
    const id = String(req.body?.id ?? '').trim().slice(0, 200)
    const normalisedId = id.toLowerCase()
    const password = String(req.body?.password ?? '').slice(0, 200)
    const address = addressOf(req)
    const key = `${address} ${normalisedId}`
    if (loginLimit.reached(key) || addressLimit.reached(address)) {
      log({ event: 'sign-in-blocked', address })
      audit({ action: 'sign-in-blocked', targetType: 'session', clientIp: address })
      throw new Refused(TOO_MANY)
    }
    // Counted before checking, so many attempts at the same moment can't slip past the limit
    loginLimit.add(key)
    addressLimit.add(address)

    const [localUser] = await db.query(`select u.user_id, u.role, u.password, u.is_demo from users u
      left join students s on s.user_id = u.user_id and u.role = 'student'
      left join staff st on st.user_id = u.user_id and u.role = 'staff'
      where lower(s.matrix_no) = $1 or st.staff_no = $1 or (u.role = 'administrator' and lower(u.username) = $1)
      order by u.seq limit 1`, [normalisedId])

    // Real students (without a local password hash) sign in through Virtual Campus;
    // demo students, local/test students with a password hash, staff and administrators stay local.
    const isVcStudent = isMatrixNo(id) && (!localUser || (localUser.role === ROLES.STUDENT && !localUser.is_demo && isVcManagedPassword(localUser.password)))
    if (isVcStudent) {
      const matrix = id.toUpperCase()
      const vc = await authenticateWithVc(vcProvider, { matrixNumber: matrix, password }, address)
      if (vc.lockedOut) {
        log({ event: 'sign-in-blocked', address })
        audit({ actorUserId: localUser?.user_id ?? null, action: 'sign-in-blocked', targetType: 'user', targetId: localUser?.user_id ?? null, clientIp: address })
        throw new Refused(vc.error || TOO_MANY)
      }
      if (vc.unavailable) {
        loginLimit.undo(key)
        addressLimit.undo(address)
        throw new Refused(vc.error || 'Virtual Campus is not available right now. Try again in a moment.', undefined, 503)
      }
      if (!vc.authenticated) {
        log({ event: 'sign-in-refused', user: localUser?.user_id, address, via: 'virtual-campus' })
        audit({ actorUserId: localUser?.user_id ?? null, action: 'sign-in-failed', targetType: 'user', targetId: localUser?.user_id ?? null, summary: 'Virtual Campus', clientIp: address })
        throw new Refused(vc.inactive ? (vc.error || 'Your Virtual Campus student status is not active.') : 'Wrong (matrix/staff) number or password.')
      }
      loginLimit.clear(key)
      addressLimit.undo(address)

      const vcMatrix = (vc.matrixNumber || matrix).toUpperCase()
      const fullName = (vc.fullName || vcMatrix).trim().slice(0, 100)
      const course = mapVcProgrammeToCourse(vc.programme || '')
      let provisioned = false
      let studentIdForResults = ''

      const txResult = await db.transaction(async (tx) => {
        await lockRecords(tx)
        const data = await loadAll(tx)
        const existingUser = data.users.find((u: any) => {
          const st = data.students.find((s: any) => s.user_id === u.user_id)
          return st && String(st.matrix_no).toLowerCase() === vcMatrix.toLowerCase()
        })
        let users = data.users
        let students = data.students
        let targetUser: any
        if (existingUser) {
          if (existingUser.is_demo) throw new Refused('Wrong (matrix/staff) number or password.')
          const student = data.students.find((s: any) => s.user_id === existingUser.user_id)
          if (existingUser.name !== fullName || existingUser.username !== vcMatrix) {
            users = users.map((u: any) => (u.user_id === existingUser.user_id ? { ...u, name: fullName, username: vcMatrix } : u))
          }
          if (student && student.course !== course) {
            students = students.map((s: any) => (s.student_id === student.student_id ? { ...s, course } : s))
          }
          targetUser = users.find((u: any) => u.user_id === existingUser.user_id)
          studentIdForResults = student?.student_id || ''
        } else {
          const takenEmails = new Set(data.users.map((u: any) => String(u.email).toLowerCase()))
          let email = `${vcMatrix.toLowerCase()}@student.usas.edu.my`
          if (takenEmails.has(email)) email = `${vcMatrix.toLowerCase()}.vc@student.usas.edu.my`
          const user_id = uid('u')
          targetUser = { user_id, username: vcMatrix, password: NO_PASSWORD, email, role: ROLES.STUDENT, name: fullName, is_demo: false }
          const student = {
            student_id: uid('st'), user_id, matrix_no: vcMatrix, course, cgpa: null, phone: '', skills: [],
            bio: '', supervisor_id: null, resume: null, pdpa_consent_at: null, results_checked_at: null,
          }
          users = [...users, targetUser]
          students = [...students, student]
          studentIdForResults = student.student_id
          provisioned = true
        }
        await saveRecords(tx, data, { ...data, users, students })
        const setCookie = await startSession(tx, req, res, targetUser)
        return { targetUser, setCookie }
      })

      txResult.setCookie?.()
      if (provisioned) {
        log({ event: 'account-created', user: txResult.targetUser.user_id, address, via: 'virtual-campus' })
        audit({ actorUserId: txResult.targetUser.user_id, action: 'account-provisioned', targetType: 'user', targetId: txResult.targetUser.user_id, summary: 'Created from Virtual Campus login', clientIp: address })
      }
      log({ event: 'sign-in', user: txResult.targetUser.user_id, role: txResult.targetUser.role, address, via: 'virtual-campus' })
      audit({ actorUserId: txResult.targetUser.user_id, action: 'sign-in', targetType: 'user', targetId: txResult.targetUser.user_id, summary: 'Virtual Campus', clientIp: address })
      scheduleResultsRefresh(studentIdForResults, vc.sessionCookie)
      const fresh = await loadAll(db)
      return res.json({ result: { ok: true }, state: stateFor(fresh, fresh.users.find((u: any) => u.user_id === txResult.targetUser.user_id)) })
    }

    // A missing account still does the scrypt work, so its timing does not tell whether it exists
    const storedPassword = localUser && !isVcManagedPassword(localUser.password) ? localUser.password : NO_MATCH_PASSWORD
    const right = await verifyPassword(password, storedPassword)
    if (!localUser || !right) {
      // The typed name is left out: people sometimes type their password there
      log({ event: 'sign-in-refused', user: localUser?.user_id, address })
      audit({ actorUserId: localUser?.user_id ?? null, action: 'sign-in-failed', targetType: 'user', targetId: localUser?.user_id ?? null, clientIp: address })
      throw new Refused('Wrong (matrix/staff) number or password.')
    }
    loginLimit.clear(key)
    addressLimit.undo(address)
    log({ event: 'sign-in', user: localUser.user_id, role: localUser.role, address })
    audit({ actorUserId: localUser.user_id, action: 'sign-in', targetType: 'user', targetId: localUser.user_id, summary: 'Password', clientIp: address })
    const setCookie = await startSession(db, req, res, localUser as { user_id: string; role: string })
    const data = await loadAll(db)
    setCookie()
    res.json({ result: { ok: true }, state: stateFor(data, data.users.find((u: any) => u.user_id === localUser.user_id)) })
  })

  // A signed-in demo account may switch to another demo account without a password; real accounts cannot.
  async function demoAccountsFor(userId: string | null) {
    if (!userId) return []
    const rows = await db.query(`select u.user_id, u.username, u.name, u.role, s.matrix_no, st.staff_no from users u
      left join students s on s.user_id = u.user_id and u.role = 'student'
      left join staff st on st.user_id = u.user_id and u.role = 'staff'
      where u.is_demo order by u.seq`)
    if (!rows.some((r: any) => r.user_id === userId)) return []
    const note = (r: any) => (r.role === ROLES.STUDENT ? `Student · ${r.matrix_no}` : r.role === ROLES.STAFF ? `Lecturer · ${r.staff_no}` : `Administrator · ${r.username}`)
    return rows.map((r: any) => ({ user_id: r.user_id, name: r.name, role: r.role, note: note(r) }))
  }

  app.get('/api/demo-accounts', async (req, res) => {
    res.json({ accounts: await demoAccountsFor(await signedInUserId(db, req)) })
  })

  app.post('/api/demo-switch', json, async (req, res) => {
    const userId = await signedInUserId(db, req)
    const target = (await demoAccountsFor(userId)).find((a: any) => a.user_id === String(req.body?.userId ?? ''))
    if (!target) throw new Refused('Only demo accounts can switch to another demo account.', undefined, 403)
    log({ event: 'demo-switch', user: userId, target: target.user_id, address: addressOf(req) })
    audit({ actorUserId: userId, action: 'demo-switch', targetType: 'user', targetId: target.user_id, clientIp: addressOf(req) })
    const setCookie = await startSession(db, req, res, target)
    const data = await loadAll(db)
    setCookie()
    res.json({ result: { ok: true }, state: stateFor(data, data.users.find((u: any) => u.user_id === target.user_id)) })
  })

  app.post('/api/logout', async (req, res) => {
    const token = readToken(req)
    if (token) await db.query('delete from sessions where token_hash = $1', [hashToken(token)])
    res.clearCookie(COOKIE, cookieOptions)
    res.json({ result: { ok: true }, state: stateFor(await loadAll(db), null) })
  })

  // Ends every session of this account ("log out from all devices")
  app.post('/api/logout-all', async (req, res) => {
    const userId = await signedInUserId(db, req)
    if (userId) {
      await revokeAllUserSessions(db, userId)
      closeEventsForUser(userId)
      audit({ actorUserId: userId, action: 'logout-all', targetType: 'user', targetId: userId, clientIp: addressOf(req) })
    }
    res.clearCookie(COOKIE, cookieOptions)
    res.json({ result: { ok: true }, state: stateFor(await loadAll(db), null) })
  })

  // Active signed-in devices for the current user (never exposes raw token hashes)
  app.get('/api/sessions', async (req, res) => {
    const userId = await signedInUserId(db, req)
    if (!userId) return res.status(401).json({ result: { ok: false, error: 'Please sign in.' } })
    const currentHash = hashToken(readToken(req) || '')
    const rows = await db.query(
      `select token_hash, user_agent, client_ip, created_at, last_active_at, expires_at
       from sessions
       where user_id = $1 and expires_at > now()
       order by (token_hash = $2) desc, last_active_at desc`,
      [userId, currentHash],
    )
    const sessions = rows.map((row: any) => ({
      id: hashToken(`view:${row.token_hash}`).slice(0, 24),
      userAgent: String(row.user_agent || ''),
      clientIp: String(row.client_ip || ''),
      createdAt: row.created_at,
      lastActiveAt: row.last_active_at,
      expiresAt: row.expires_at,
      current: row.token_hash === currentHash,
    }))
    res.json({ result: { ok: true }, sessions })
  })

  app.post('/api/sessions/revoke', json, async (req, res) => {
    const userId = await signedInUserId(db, req)
    if (!userId) return res.status(401).json({ result: { ok: false, error: 'Please sign in.' } })
    const id = String(req.body?.id ?? '')
    const currentHash = hashToken(readToken(req) || '')
    const rows = await db.query('select token_hash from sessions where user_id = $1 and expires_at > now()', [userId])
    const target = rows.find((row: any) => hashToken(`view:${row.token_hash}`).slice(0, 24) === id)
    if (!target) return res.status(404).json({ result: { ok: false, error: 'Session not found.' } })
    await db.query('delete from sessions where token_hash = $1 and user_id = $2', [target.token_hash, userId])
    closeEventsForUser(userId)
    audit({ actorUserId: userId, action: 'revoke-session', targetType: 'session', clientIp: addressOf(req) })
    const revokedCurrent = target.token_hash === currentHash
    if (revokedCurrent) res.clearCookie(COOKIE, cookieOptions)
    res.json({ result: { ok: true, revokedCurrent } })
  })

  app.post('/api/sessions/revoke-others', async (req, res) => {
    const userId = await signedInUserId(db, req)
    if (!userId) return res.status(401).json({ result: { ok: false, error: 'Please sign in.' } })
    const currentHash = hashToken(readToken(req) || '')
    await db.query('delete from sessions where user_id = $1 and token_hash <> $2', [userId, currentHash])
    closeEventsForUser(userId)
    audit({ actorUserId: userId, action: 'revoke-other-sessions', targetType: 'user', targetId: userId, clientIp: addressOf(req) })
    res.json({ result: { ok: true } })
  })

  // Direct chat between each student and coordinator (admin) or academic supervisor (staff)
  app.get('/api/messages', async (req, res) => {
    const userId = await signedInUserId(db, req)
    if (!userId) return res.status(401).json({ result: { ok: false, error: 'Please sign in.' } })
    const [me] = await db.query('select user_id, role, name from users where user_id = $1', [userId])
    if (!me) return res.status(401).json({ result: { ok: false, error: 'Please sign in.' } })

    const [coordinator] = await db.query(
      `select user_id, name from users
       where role = $1
       order by (lower(name) like '%hanis%') desc, seq asc
       limit 1`,
      [ROLES.ADMIN],
    )
    const activeRows = await db.query(
      `select distinct user_id from sessions where expires_at > now() and last_active_at > now() - interval '5 minutes'`,
    )
    const activeSet = new Set<string>(activeRows.map((r: any) => String(r.user_id)))
    const isOnline = (id: string) => Boolean(id && (sseClients.get(id)?.size || activeSet.has(id)))

    if (me.role === ROLES.STUDENT) {
      const [studentRow] = await db.query(
        `select s.supervisor_id, st.user_id as supervisor_user_id, u.name as supervisor_name
         from students s
         left join staff st on st.staff_id = s.supervisor_id
         left join users u on u.user_id = st.user_id
         where s.user_id = $1`,
        [userId],
      )
      const contacts: any[] = []
      if (coordinator) {
        contacts.push({
          user_id: coordinator.user_id,
          name: coordinator.name,
          role: ROLES.ADMIN,
          subtitle: 'Industrial Training Coordinator',
          online: isOnline(coordinator.user_id),
        })
      }
      if (studentRow?.supervisor_user_id) {
        contacts.push({
          user_id: studentRow.supervisor_user_id,
          name: studentRow.supervisor_name || 'Academic Supervisor',
          role: ROLES.STAFF,
          subtitle: 'Academic Supervisor',
          online: isOnline(studentRow.supervisor_user_id),
        })
      }
      const requestedPeer = String(req.query.peerUserId || '')
      const activePeer = contacts.find((c) => c.user_id === requestedPeer) || contacts[0] || null
      const peerId = activePeer?.user_id || ''

      const messages = peerId
        ? await db.query(
            `select m.message_id, m.student_user_id, m.sender_user_id, m.peer_user_id, m.body, m.read_at, m.created_at,
                    u.name as sender_name, u.role as sender_role
             from messages m
             join users u on u.user_id = m.sender_user_id
             where m.student_user_id = $1
               and (m.peer_user_id = $2 or (m.peer_user_id is null and $3 = true))
             order by m.created_at asc, m.seq asc`,
            [userId, peerId, activePeer?.role === ROLES.ADMIN],
          )
        : []

      return res.json({
        result: { ok: true },
        coordinator: activePeer
          ? { user_id: activePeer.user_id, name: activePeer.name, online: activePeer.online, role: activePeer.role, subtitle: activePeer.subtitle }
          : { user_id: '', name: 'Coordinator', online: false },
        contacts,
        selectedPeerId: peerId,
        threads: [],
        messages,
      })
    }

    // Staff sees only students assigned to them; admin sees all students
    let students: any[] = []
    if (me.role === ROLES.STAFF) {
      const [staffRow] = await db.query('select staff_id from staff where user_id = $1', [userId])
      students = staffRow
        ? await db.query(
            `select u.user_id, u.name, s.matrix_no, s.course,
                    (select body from messages m where m.student_user_id = u.user_id and m.peer_user_id = $2 order by m.created_at desc, m.seq desc limit 1) as last_message,
                    (select created_at from messages m where m.student_user_id = u.user_id and m.peer_user_id = $2 order by m.created_at desc, m.seq desc limit 1) as last_message_at,
                    (select count(*)::int from messages m where m.student_user_id = u.user_id and m.peer_user_id = $2 and m.sender_user_id = u.user_id and m.read_at is null) as unread_count
             from users u
             join students s on s.user_id = u.user_id
             where s.supervisor_id = $1
             order by (select max(created_at) from messages m where m.student_user_id = u.user_id and m.peer_user_id = $2) desc nulls last, u.name asc`,
            [staffRow.staff_id, userId],
          )
        : []
    } else {
      students = await db.query(
        `select u.user_id, u.name, s.matrix_no, s.course,
                (select body from messages m where m.student_user_id = u.user_id and (m.peer_user_id = $1 or m.peer_user_id is null) order by m.created_at desc, m.seq desc limit 1) as last_message,
                (select created_at from messages m where m.student_user_id = u.user_id and (m.peer_user_id = $1 or m.peer_user_id is null) order by m.created_at desc, m.seq desc limit 1) as last_message_at,
                (select count(*)::int from messages m where m.student_user_id = u.user_id and (m.peer_user_id = $1 or m.peer_user_id is null) and m.sender_user_id = u.user_id and m.read_at is null) as unread_count
         from users u
         join students s on s.user_id = u.user_id
         order by (select max(created_at) from messages m where m.student_user_id = u.user_id and (m.peer_user_id = $1 or m.peer_user_id is null)) desc nulls last, u.name asc`,
        [coordinator?.user_id || userId],
      )
    }

    const requestedStudentId = String(req.query.studentUserId || '')
    const allowedStudent = requestedStudentId
      ? students.find((row: any) => row.user_id === requestedStudentId)
      : students[0]
    const selectedStudentId = allowedStudent?.user_id || ''
    const peerKey = me.role === ROLES.STAFF ? userId : (coordinator?.user_id || userId)
    const messages = selectedStudentId
      ? await db.query(
          `select m.message_id, m.student_user_id, m.sender_user_id, m.peer_user_id, m.body, m.read_at, m.created_at,
                  u.name as sender_name, u.role as sender_role
           from messages m
           join users u on u.user_id = m.sender_user_id
           where m.student_user_id = $1
             and (m.peer_user_id = $2 or (m.peer_user_id is null and $3 = true))
           order by m.created_at asc, m.seq asc`,
          [selectedStudentId, peerKey, me.role === ROLES.ADMIN],
        )
      : []

    res.json({
      result: { ok: true },
      coordinator: { user_id: me.user_id, name: me.name, online: true },
      contacts: [],
      selectedStudentId,
      threads: students.map((row: any) => ({
        student_user_id: row.user_id,
        name: row.name,
        matrix_no: row.matrix_no,
        course: row.course,
        last_message: row.last_message || '',
        last_message_at: row.last_message_at || null,
        unread_count: Number(row.unread_count || 0),
        online: isOnline(row.user_id),
      })),
      messages,
    })
  })

  app.post('/api/messages', json, async (req, res) => {
    const userId = await signedInUserId(db, req)
    if (!userId) return res.status(401).json({ result: { ok: false, error: 'Please sign in.' } })
    const [me] = await db.query('select user_id, role, name from users where user_id = $1', [userId])
    if (!me) return res.status(401).json({ result: { ok: false, error: 'Please sign in.' } })

    const text = String(req.body?.body ?? '').trim()
    if (!text) return res.status(400).json({ result: { ok: false, error: 'Message cannot be empty.' } })
    if (text.length > 2000) return res.status(400).json({ result: { ok: false, error: 'Message must be under 2,000 characters.' } })

    const [coordinator] = await db.query(
      `select user_id from users where role = $1 order by (lower(name) like '%hanis%') desc, seq asc limit 1`,
      [ROLES.ADMIN],
    )

    let targetStudentUserId = ''
    let peerUserId = ''
    const recipientIds: string[] = []

    if (me.role === ROLES.STUDENT) {
      targetStudentUserId = userId
      const requestedPeer = String(req.body?.peerUserId || coordinator?.user_id || '')
      const [peer] = await db.query('select user_id, role from users where user_id = $1', [requestedPeer])
      if (!peer || (peer.role !== ROLES.ADMIN && peer.role !== ROLES.STAFF)) {
        return res.status(404).json({ result: { ok: false, error: 'Recipient not found.' } })
      }
      if (peer.role === ROLES.STAFF) {
        const [assigned] = await db.query(
          `select s.student_id from students s join staff st on st.staff_id = s.supervisor_id where s.user_id = $1 and st.user_id = $2`,
          [userId, peer.user_id],
        )
        if (!assigned) return res.status(403).json({ result: { ok: false, error: 'You can only message your assigned academic supervisor.' } })
        recipientIds.push(peer.user_id)
        peerUserId = peer.user_id
      } else {
        const admins = await db.query('select user_id from users where role = $1', [ROLES.ADMIN])
        for (const a of admins) recipientIds.push(a.user_id)
        // All administrators share the coordinator inbox that the student and admin screens read
        peerUserId = coordinator?.user_id || peer.user_id
      }
    } else if (me.role === ROLES.STAFF) {
      targetStudentUserId = String(req.body?.studentUserId ?? '')
      const [assigned] = await db.query(
        `select s.user_id from students s join staff st on st.staff_id = s.supervisor_id where s.user_id = $1 and st.user_id = $2`,
        [targetStudentUserId, userId],
      )
      if (!assigned) return res.status(403).json({ result: { ok: false, error: 'You can only message your supervised students.' } })
      peerUserId = userId
      recipientIds.push(targetStudentUserId)
    } else {
      targetStudentUserId = String(req.body?.studentUserId ?? '')
      const [studentUser] = await db.query('select user_id from users where user_id = $1 and role = $2', [targetStudentUserId, ROLES.STUDENT])
      if (!studentUser) return res.status(404).json({ result: { ok: false, error: 'Student conversation not found.' } })
      peerUserId = coordinator?.user_id || userId
      recipientIds.push(targetStudentUserId)
    }

    const messageId = uid('msg')
    const [inserted] = await db.query(
      `insert into messages (message_id, student_user_id, sender_user_id, peer_user_id, body)
       values ($1, $2, $3, $4, $5)
       returning message_id, student_user_id, sender_user_id, peer_user_id, body, read_at, created_at`,
      [messageId, targetStudentUserId, userId, peerUserId, text],
    )

    const toastText = `New message from ${me.name}`
    for (const recipientId of recipientIds) {
      broadcastToUser(recipientId, { message: toastText, link: '/app/messages' })
      await db.query(
        'insert into notifications (notification_id, user_id, text, link, read) values ($1, $2, $3, $4, false)',
        [uid('n'), recipientId, toastText, '/app/messages'],
      ).catch(() => {})
    }

    res.json({
      result: { ok: true },
      message: { ...inserted, sender_name: me.name, sender_role: me.role },
    })
  })

  app.post('/api/messages/read', json, async (req, res) => {
    const userId = await signedInUserId(db, req)
    if (!userId) return res.status(401).json({ result: { ok: false, error: 'Please sign in.' } })
    const [me] = await db.query('select user_id, role from users where user_id = $1', [userId])
    if (!me) return res.status(401).json({ result: { ok: false, error: 'Please sign in.' } })
    const targetStudentUserId = me.role === ROLES.STUDENT ? userId : String(req.body?.studentUserId ?? '')
    if (!targetStudentUserId) return res.json({ result: { ok: true } })
    if (me.role === ROLES.STAFF) {
      const [assigned] = await db.query(
        `select s.student_id from students s join staff st on st.staff_id = s.supervisor_id where s.user_id = $1 and st.user_id = $2`,
        [targetStudentUserId, userId],
      )
      if (!assigned) return res.status(403).json({ result: { ok: false, error: 'You can only update conversations for your supervised students.' } })
      await db.query(
        'update messages set read_at = now() where student_user_id = $1 and peer_user_id = $2 and sender_user_id <> $2 and read_at is null',
        [targetStudentUserId, userId],
      )
      return res.json({ result: { ok: true } })
    }
    const peerUserId = String(req.body?.peerUserId || '')
    if (peerUserId) {
      await db.query(
        'update messages set read_at = now() where student_user_id = $1 and (peer_user_id = $2 or (peer_user_id is null and $3 = true)) and sender_user_id <> $4 and read_at is null',
        [targetStudentUserId, peerUserId, me.role === ROLES.ADMIN, userId],
      )
    } else if (me.role === ROLES.ADMIN) {
      const [coordinator] = await db.query(
        `select user_id from users where role = $1 order by (lower(name) like '%hanis%') desc, seq asc limit 1`,
        [ROLES.ADMIN],
      )
      await db.query(
        'update messages set read_at = now() where student_user_id = $1 and (peer_user_id = $2 or peer_user_id is null) and sender_user_id <> $3 and read_at is null',
        [targetStudentUserId, coordinator?.user_id || userId, userId],
      )
    } else {
      await db.query(
        'update messages set read_at = now() where student_user_id = $1 and sender_user_id <> $2 and read_at is null',
        [targetStudentUserId, userId],
      )
    }
    res.json({ result: { ok: true } })
  })

  // Lightweight live typing indicator over SSE (never writes to database)
  app.post('/api/messages/typing', json, async (req, res) => {
    const userId = await signedInUserId(db, req)
    if (!userId) return res.status(401).json({ result: { ok: false } })
    const [me] = await db.query('select user_id, role from users where user_id = $1', [userId])
    if (!me) return res.status(401).json({ result: { ok: false } })
    if (typingLimit.reached(userId)) return res.status(429).json({ result: { ok: false } })
    typingLimit.add(userId)

    const typing = Boolean(req.body?.typing)
    const [coordinator] = await db.query(
      `select user_id from users where role = $1 order by (lower(name) like '%hanis%') desc, seq asc limit 1`,
      [ROLES.ADMIN],
    )

    if (me.role === ROLES.STUDENT) {
      const peerUserId = String(req.body?.peerUserId || coordinator?.user_id || '')
      const [peer] = await db.query('select user_id, role from users where user_id = $1', [peerUserId])
      if (!peer) return res.json({ result: { ok: true } })
      if (peer.role === ROLES.STAFF) {
        const [assigned] = await db.query(
          `select s.student_id from students s join staff st on st.staff_id = s.supervisor_id where s.user_id = $1 and st.user_id = $2`,
          [userId, peer.user_id],
        )
        if (!assigned) return res.status(403).json({ result: { ok: false } })
        broadcastEventToUser(peer.user_id, 'typing', { fromUserId: userId, studentUserId: userId, typing })
      } else if (peer.role === ROLES.ADMIN) {
        const admins = await db.query('select user_id from users where role = $1', [ROLES.ADMIN])
        for (const a of admins) {
          broadcastEventToUser(a.user_id, 'typing', { fromUserId: userId, studentUserId: userId, typing })
        }
      }
      return res.json({ result: { ok: true } })
    }

    const targetStudentUserId = String(req.body?.studentUserId || '')
    if (!targetStudentUserId) return res.json({ result: { ok: true } })
    if (me.role === ROLES.STAFF) {
      const [assigned] = await db.query(
        `select s.student_id from students s join staff st on st.staff_id = s.supervisor_id where s.user_id = $1 and st.user_id = $2`,
        [targetStudentUserId, userId],
      )
      if (!assigned) return res.status(403).json({ result: { ok: false } })
    }
    broadcastEventToUser(targetStudentUserId, 'typing', { fromUserId: userId, studentUserId: targetStudentUserId, typing })
    res.json({ result: { ok: true } })
  })

  app.post('/api/actions/:name', json, async (req, res) => {
    const { name } = req.params
    let prepared: PasswordTools | undefined
    if (PASSWORD_ACTIONS.has(name)) {
      const data = await loadAll(db)
      const userId = await signedInUserId(db, req)
      const user = data.users.find((u: any) => u.user_id === userId)
      mustBeSignedIn(user)
      const guessKey = `current password of ${user.user_id}`
      if (name === 'changePassword' && loginLimit.reached(guessKey)) throw new Refused(TOO_MANY, 'current')
      const prefix = await preparePasswords(data, user, name, checkRequest(name, req.body?.args, { data, user }))
      if (prefix.refused?.field === 'current') loginLimit.add(guessKey)
      if (prefix.refused) return res.json({ result: answer(prefix.refused) })
      prepared = prefix.passwords
    }
    const reply = await change(req, async ({ tx, data, user, run }: any) => {
      mustBeSignedIn(user)
      const args = checkRequest(name, req.body?.args, { data, user })
      const { result, after } = await run(name, args, prepared ?? passwords)
      if (result.ok && (user.role === ROLES.ADMIN || name === 'changePassword')) {
        log({ event: name, user: user.user_id, target: typeof args[0] === 'string' && name !== 'changePassword' ? args[0] : undefined, address: addressOf(req) })
      }
      if (result.ok) {
        audit({
          actorUserId: user.user_id,
          action: name,
          targetType: 'action',
          targetId: typeof args[0] === 'string' && name !== 'changePassword' ? args[0].slice(0, 120) : null,
          summary: `${user.role} action`,
          clientIp: addressOf(req),
        })
      }
      // Auto-tag only newly created applications and internships with the active LI intake session
      if (result.ok && (name === 'applyToCompany' || name === 'assignToCompany')) {
        const [activeSession] = await tx.query('select session_id from intake_sessions where is_active = true limit 1')
        if (activeSession?.session_id) {
          if (name === 'applyToCompany') {
            const beforeIds = new Set((data.applications || []).map((a: any) => a.application_id))
            const createdIds = (after.applications || [])
              .filter((a: any) => !beforeIds.has(a.application_id))
              .map((a: any) => a.application_id)
            if (createdIds.length) {
              await tx.query('update applications set session_id = $1 where application_id = any($2::text[])', [activeSession.session_id, createdIds])
            }
          } else {
            const beforeIds = new Set((data.internships || []).map((i: any) => i.internship_id))
            const createdIds = (after.internships || [])
              .filter((i: any) => !beforeIds.has(i.internship_id))
              .map((i: any) => i.internship_id)
            if (createdIds.length) {
              await tx.query('update internships set session_id = $1 where internship_id = any($2::text[])', [activeSession.session_id, createdIds])
            }
          }
        }
      }
      // A new password signs out every other browser of that account
      if (result.ok && name === 'changePassword') {
        await tx.query('delete from sessions where user_id = $1 and token_hash <> $2', [user.user_id, hashToken(readToken(req) || '')])
        closeEventsForUser(user.user_id)
      }
      if (result.ok && name === 'updateAccount' && args[1].password) {
        await tx.query('delete from sessions where user_id = $1', [args[0]])
        closeEventsForUser(args[0])
      }
      if (result.ok && name === 'removeAccount') closeEventsForUser(args[0])
      return { result: answer(result), state: stateFor(after, after.users.find((u: any) => u.user_id === user.user_id)) }
    }, name)
    res.json(reply)
  })

  const pdf = express.raw({ type: 'application/pdf', limit: MAX_RESUME_BYTES })

  app.post('/api/resume', pdf, async (req, res) => {
    const file = req.body
    if (!Buffer.isBuffer(file) || !file.subarray(0, 5).equals(Buffer.from('%PDF-'))) throw new Refused('This file is not a PDF.')
    const file_name = String(req.query.name ?? '').replace(/[\u0000-\u001f\u007f/\\]/g, '').trim().slice(0, 200) || 'resume.pdf'
    const reply = await change(req, async ({ tx, data, user, run }: any) => {
      mustBeSignedIn(user)
      if (user.role !== ROLES.STUDENT) throw new Refused('Only students submit a resume.', undefined, 403)
      const student = data.students.find((s: any) => s.user_id === user.user_id)
      const file_id = uid('file')
      await tx.query('insert into resume_files (file_id, student_id, content) values ($1, $2, $3)', [file_id, student.student_id, file])
      const { result, after } = await run('submitResume', [student.student_id, { file_id, file_name, size: file.length }])
      return { result: answer(result), state: stateFor(after, after.users.find((u: any) => u.user_id === user.user_id)) }
    }, 'submitResume')
    res.json(reply)
  })

  app.get('/api/files/:id', async (req, res) => {
    const userId = await signedInUserId(db, req)
    const [file] = userId ? await db.query('select student_id, content from resume_files where file_id = $1', [req.params.id]) : []
    const data = file && await loadAll(db)
    const user = data?.users.find((u: any) => u.user_id === userId)
    // The same answer whether the file is missing or private
    if (!user || !mayOpenResume(data, user, file.student_id)) return res.status(404).type('text').send('This file is not available.')
    const { resume } = data.students.find((s: any) => s.student_id === file.student_id)
    const name = [resume, resume?.approved_version].find((r: any) => r?.file_id === req.params.id)?.file_name || 'resume.pdf'
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'self'", // our own pages show it in a frame
      'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
    })
    res.send(Buffer.from(file.content))
  })

  // Expired sessions are removed in the background
  const pruneTimer = setInterval(() => {
    db.query('delete from sessions where expires_at < now()').catch(() => {})
  }, 60 * 60 * 1000)
  pruneTimer.unref?.()

  // Seed default intake sessions if empty and map existing placements by date range
  const seedDefaultIntakeSessions = async () => {
    const existing = await db.query('select count(*)::int as n from intake_sessions')
    if (Number(existing[0]?.n || 0) === 0) {
      await db.query(
        `insert into intake_sessions (session_id, label, start_date, end_date, is_active)
         values
           ('li-2025-2026-s2', '2025/2026 Sem 2', '2025-09-01', '2026-02-28', false),
           ('li-2026-2027-s1', '2026/2027 Sem 1', '2026-03-01', '2026-08-31', true)
         on conflict (session_id) do nothing`,
      )
    }
    await db.query(
      `update internships i set session_id = s.session_id
       from intake_sessions s
       where i.session_id is null and i.start_date >= s.start_date and i.start_date <= s.end_date`,
    ).catch(() => {})
    await db.query(
      `update applications a set session_id = s.session_id
       from intake_sessions s
       where a.session_id is null and a.date_applied >= (s.start_date - interval '90 days') and a.date_applied <= s.end_date`,
    ).catch(() => {})
  }
  void seedDefaultIntakeSessions().catch(() => {})

  // Intake sessions (LI cohorts)
  app.get('/api/intake-sessions', async (req, res) => {
    const userId = await signedInUserId(db, req)
    if (!userId) return res.status(401).json({ result: { ok: false, error: 'Please sign in.' } })
    const sessions = await db.query(
      `select session_id, label, start_date::text as start_date, end_date::text as end_date, is_active, created_at
       from intake_sessions
       order by is_active desc, start_date desc`,
    )
    res.json({ result: { ok: true }, sessions })
  })

  app.post('/api/intake-sessions', json, async (req, res) => {
    const userId = await signedInUserId(db, req)
    if (!userId) return res.status(401).json({ result: { ok: false, error: 'Please sign in.' } })
    const [me] = await db.query('select role from users where user_id = $1', [userId])
    if (me?.role !== ROLES.ADMIN) return res.status(403).json({ result: { ok: false, error: 'Only administrators can manage intake sessions.' } })

    const label = String(req.body?.label ?? '').trim().slice(0, 80)
    const startDate = String(req.body?.start_date ?? '').trim()
    const endDate = String(req.body?.end_date ?? '').trim()
    const isActive = Boolean(req.body?.is_active)
    if (!label || !/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      return res.status(400).json({ result: { ok: false, error: 'Provide a valid label, start date, and end date.' } })
    }
    if (endDate <= startDate) {
      return res.status(400).json({ result: { ok: false, error: 'End date must be after start date.' } })
    }
    const sessionId = `li-${uid('s')}`
    await db.transaction(async (tx) => {
      if (isActive) await tx.query('update intake_sessions set is_active = false')
      await tx.query(
        'insert into intake_sessions (session_id, label, start_date, end_date, is_active) values ($1, $2, $3, $4, $5)',
        [sessionId, label, startDate, endDate, isActive],
      )
    })
    audit({ actorUserId: userId, action: 'intake-session-create', targetType: 'intake_session', targetId: sessionId, summary: label, clientIp: addressOf(req) })
    const sessions = await db.query(
      `select session_id, label, start_date::text as start_date, end_date::text as end_date, is_active, created_at
       from intake_sessions order by is_active desc, start_date desc`,
    )
    res.json({ result: { ok: true }, sessions })
  })

  app.post('/api/intake-sessions/activate', json, async (req, res) => {
    const userId = await signedInUserId(db, req)
    if (!userId) return res.status(401).json({ result: { ok: false, error: 'Please sign in.' } })
    const [me] = await db.query('select role from users where user_id = $1', [userId])
    if (me?.role !== ROLES.ADMIN) return res.status(403).json({ result: { ok: false, error: 'Only administrators can manage intake sessions.' } })

    const sessionId = String(req.body?.sessionId ?? '')
    const [found] = await db.query('select session_id from intake_sessions where session_id = $1', [sessionId])
    if (!found) return res.status(404).json({ result: { ok: false, error: 'Intake session not found.' } })

    await db.transaction(async (tx) => {
      await tx.query('update intake_sessions set is_active = false')
      await tx.query('update intake_sessions set is_active = true where session_id = $1', [sessionId])
    })
    audit({ actorUserId: userId, action: 'intake-session-activate', targetType: 'intake_session', targetId: sessionId, clientIp: addressOf(req) })
    const sessions = await db.query(
      `select session_id, label, start_date::text as start_date, end_date::text as end_date, is_active, created_at
       from intake_sessions order by is_active desc, start_date desc`,
    )
    res.json({ result: { ok: true }, sessions })
  })

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }))

  app.use((error: any, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(error)
    if (error instanceof Refused) {
      return res.status(error.status).json({ result: { ok: false, error: error.message, field: error.field } })
    }
    if (error?.type === 'entity.too.large') return res.status(413).json({ result: { ok: false, error: 'This is too large. A resume must be under 1 MB.' } })
    if (error?.status >= 400 && error?.status < 500) return res.status(error.status).json({ result: { ok: false, error: 'This request is not valid.' } })
    console.error(new Date().toISOString(), req.method, req.path, error)
    res.status(500).json({ result: { ok: false, error: 'Something went wrong on the server. Nothing was saved. Try again.' } })
  })

  return app
}
