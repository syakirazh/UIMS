import { createRateLimiter, visitorKey } from './rateLimiter.js'

export interface VcCredentials {
  matrixNumber: string
  password: string
}

export interface VcProfileResult {
  authenticated: boolean
  matrixNumber?: string
  fullName?: string
  programme?: string
  latestCgpa?: number | null
  sessionCookie?: string
  status?: string
  error?: string
  lockedOut?: boolean
  unavailable?: boolean
  inactive?: boolean
}

export interface VcProvider {
  verifyAndFetchProfile: (credentials: VcCredentials) => Promise<VcProfileResult>
}

const LIMIT_MESSAGE = 'Too many failed attempts. Please wait 30 minutes before trying again.'
const INVALID_MESSAGE = 'Invalid matrix number or VC password.'
const UNAVAILABLE_MESSAGE = 'Virtual Campus is not available right now. Try again in a moment.'
const DEFAULT_PORTAL = 'https://vcampus.usas.edu.my'
const DEFAULT_STUDENT = 'https://student2.usas.edu.my/v2'

// Limit VC password guessing per matrix number (strict) and per shared campus IP (higher)
const matrixFailureLimiter = createRateLimiter({ max: 5, minutes: 30 })
const ipFailureLimiter = createRateLimiter({ max: 120, minutes: 30 })

// Maps a Virtual Campus programme name to a UIMS course, keeping the raw name when unknown.
export function mapVcProgrammeToCourse(programme: string): string {
  const text = String(programme ?? '').toUpperCase()
  const diploma = text.includes('DIPLOMA')
  if (text.includes('MULTIMEDIA')) {
    return diploma ? 'Diploma in Multimedia' : 'BSc Multimedia'
  }
  if (text.includes('SAINS KOMPUTER') || text.includes('COMPUTER SCIENCE') || text.includes('TEKNOLOGI MAKLUMAT') || text.includes('INFORMATION TECH')) {
    return diploma ? 'Diploma in Information Technology' : 'BSc Computer Science'
  }
  return String(programme ?? '').trim().slice(0, 120) || 'Unspecified programme'
}

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#39;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim()
}

function tableValue(html: string, labelPattern: RegExp): string | null {
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi
  let rowMatch: RegExpExecArray | null
  while ((rowMatch = rowRegex.exec(html)) !== null) {
    const cells = [...rowMatch[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => stripHtml(m[1]))
    if (cells.length >= 2 && labelPattern.test(cells[0])) return cells[1] || null
  }
  return null
}

// Local fixture provider, so tests and CI never call the live VC portal
export const fixtureVcProvider: VcProvider = {
  async verifyAndFetchProfile({ matrixNumber, password }) {
    const normalizedMatrix = matrixNumber.trim().toUpperCase()
    if (normalizedMatrix === 'I21200001' && password === 'fixture-pass') {
      return {
        authenticated: true,
        matrixNumber: normalizedMatrix,
        fullName: 'Aisyah Binti Karim',
        programme: 'IJAZAH SARJANA MUDA SAINS KOMPUTER (KEPUJIAN)',
        latestCgpa: 3.68,
        status: 'AKTIF (MENDAFTAR)',
      }
    }
    return { authenticated: false, error: INVALID_MESSAGE }
  },
}

export interface VcHttpOptions {
  fetchImpl?: typeof fetch
  portalBase?: string
  studentBase?: string
  timeoutMs?: number
}

// Real Virtual Campus login: portal check -> student2 session -> student-studies page.
// Passwords are only forwarded to the university portal and never logged or stored.
export function createVcHttpProvider(options: VcHttpOptions = {}): VcProvider {
  const fetchImpl = options.fetchImpl ?? fetch
  const portalBase = options.portalBase ?? DEFAULT_PORTAL
  const studentBase = options.studentBase ?? DEFAULT_STUDENT
  const timeout = options.timeoutMs ?? 20_000

  const unavailable = (): VcProfileResult => ({ authenticated: false, unavailable: true, error: UNAVAILABLE_MESSAGE })

  return {
    async verifyAndFetchProfile({ matrixNumber, password }) {
      const matrix = matrixNumber.trim().toUpperCase()
      try {
        const check = await fetchImpl(`${portalBase}/logmasuk_check.php`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            username_send: matrix,
            password_send: password,
            btnLogin_send: 'Login',
            nextPage_send: '',
          }).toString(),
          redirect: 'manual',
          signal: AbortSignal.timeout(timeout),
        })
        const payload = await check.json().catch(() => null)
        if (!payload || payload.status !== 'success_pelajar') {
          return { authenticated: false, error: INVALID_MESSAGE }
        }

        const loginRes = await fetchImpl(`${studentBase}/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            txtMatrik: String(payload.username1 ?? matrix),
            txtPwd: String(payload.password1 ?? password),
            'submit-student': 'Login',
          }).toString(),
          redirect: 'manual',
          signal: AbortSignal.timeout(timeout),
        })
        const cookies = typeof loginRes.headers.getSetCookie === 'function'
          ? loginRes.headers.getSetCookie()
          : [loginRes.headers.get('set-cookie') || '']
        const session = cookies.map((c) => /PHPSESSID=[^;]+/i.exec(c)?.[0]).find(Boolean)
        if (!session) return { authenticated: false, error: INVALID_MESSAGE }

        const pageRes = await fetchImpl(`${studentBase}/?m=info&sm=student-studies`, {
          headers: { Cookie: session },
          redirect: 'manual',
          signal: AbortSignal.timeout(timeout),
        })
        if (!pageRes.ok) return unavailable()
        const html = await pageRes.text()

        const rawMatrix = tableValue(html, /^no\.?\s*matrik$/i)
        if (!rawMatrix || rawMatrix.trim().toUpperCase() !== matrix) {
          return { authenticated: false, error: INVALID_MESSAGE }
        }
        const status = tableValue(html, /^status\s*pelajar$/i) || ''
        if (!/AKTIF/i.test(status)) {
          return { authenticated: false, inactive: true, error: 'Your Virtual Campus student status is not active. Contact the Admission and Records Division.' }
        }
        const header = /<td[^>]*valign=['"]bottom['"][^>]*>([^<(]+)\(([^)]+)\)<\/td>/i.exec(html)
        const rawName = tableValue(html, /^nama$/i) || header?.[1] || ''
        const fullName = header?.[1]?.trim() || titleCase(rawName) || matrix
        const programme = tableValue(html, /^program$/i) || ''
        const semester = tableValue(html, /^semester\s*semasa/i)

        return {
          authenticated: true,
          matrixNumber: rawMatrix.trim().toUpperCase(),
          fullName,
          programme,
          status,
          semester: semester || undefined,
          sessionCookie: session,
        }
      } catch {
        return unavailable()
      }
    },
  }
}

// Never logs passwords, and rate limits before calling the provider.
// Unknown matrix numbers and wrong passwords share one error message.
export async function authenticateWithVc(
  provider: VcProvider,
  credentials: VcCredentials,
  clientIp: string,
): Promise<VcProfileResult> {
  const normalizedMatrix = credentials.matrixNumber.trim().toUpperCase()
  const ipKey = `vc-ip:${visitorKey(clientIp)}`
  const matrixKey = `vc-matrix:${normalizedMatrix}`

  if (ipFailureLimiter.isLimitReached(ipKey) || matrixFailureLimiter.isLimitReached(matrixKey)) {
    return { authenticated: false, lockedOut: true, error: LIMIT_MESSAGE }
  }

  const result = await provider.verifyAndFetchProfile({
    matrixNumber: normalizedMatrix,
    password: credentials.password,
  })

  if (!result.authenticated) {
    if (result.unavailable) return result
    ipFailureLimiter.recordAttempt(ipKey)
    matrixFailureLimiter.recordAttempt(matrixKey)
    return result.inactive ? result : { authenticated: false, error: INVALID_MESSAGE }
  }

  matrixFailureLimiter.clearAttempts(matrixKey)
  return result
}
