// Fetches USAS Virtual Campus exam slips server-side and extracts GPA/CGPA only.
// The slip PDF also contains IC number and home address; extracted text is only scanned for
// the GPA/CGPA lines and the full text is never stored or logged.
import { extractText } from 'unpdf'
import {
  formatAcademicSemesterLabel,
  parseExamSlipListHtml,
  parseGpaCgpaFromSlipText,
  type ExamSlipSummary,
  type ParsedExamSlipList,
} from './parsers/examSlipParser.js'

const DEFAULT_STUDENT = 'https://student2.usas.edu.my/v2'
const MAX_SLIP_PDF_BYTES = 5 * 1024 * 1024

export interface VcSlipOptions {
  fetchImpl?: typeof fetch
  studentBase?: string
  timeoutMs?: number
  pdfTimeoutMs?: number
  onDiag?: (reason: string) => void
}

export interface VcSlipResult {
  semesterLabel: string
  academicSession: string
  semesterNumber: number
  gpa: number
  cgpa: number
}

function baseUrl(options: VcSlipOptions): string {
  return options.studentBase ?? DEFAULT_STUDENT
}

export async function fetchVcExamSlipIndex(cookie: string, options: VcSlipOptions = {}): Promise<ParsedExamSlipList> {
  const fetchImpl = options.fetchImpl ?? fetch
  const response = await fetchImpl(`${baseUrl(options)}/?m=exam&sm=check-slip-exam`, {
    headers: { Cookie: cookie },
    redirect: 'manual',
    signal: AbortSignal.timeout(options.timeoutMs ?? 30_000),
  })
  if (!response.ok) throw new Error(`VC slip list answered HTTP ${response.status}`)
  return parseExamSlipListHtml(await response.text())
}

function findToken(html: string): string | null {
  const nameFirst = /<input[^>]*name=["']token["'][^>]*value=["']([^"']+)["'][^>]*>/i.exec(html)
  if (nameFirst) return nameFirst[1]
  const valueFirst = /<input[^>]*value=["']([^"']+)["'][^>]*name=["']token["'][^>]*>/i.exec(html)
  return valueFirst?.[1] ?? null
}

// Extracts PDF text with full font/CMap support using unpdf (serverless PDF.js, no worker crash).
async function extractPdfTextWithUnpdf(pdfBuffer: Buffer): Promise<string> {
  const data = new Uint8Array(pdfBuffer.buffer, pdfBuffer.byteOffset, pdfBuffer.byteLength)
  const { text } = await extractText(data, { mergePages: true })
  return Array.isArray(text) ? text.join('\n') : String(text || '')
}

export async function fetchVcSlipPdfText(cookie: string, printId: string, options: VcSlipOptions = {}): Promise<string | null> {
  const fetchImpl = options.fetchImpl ?? fetch
  const timeout = options.timeoutMs ?? 30_000
  const idPageUrl = `${baseUrl(options)}/?m=exam&sm=check-slip-exam&idprint=${encodeURIComponent(printId)}`
  const idPage = await fetchImpl(idPageUrl, {
    headers: { Cookie: cookie },
    redirect: 'manual',
    signal: AbortSignal.timeout(timeout),
  })
  if (!idPage.ok) throw new Error(`VC slip page answered HTTP ${idPage.status}`)
  const token = findToken(await idPage.text())
  if (!token) {
    options.onDiag?.('no-token')
    return null
  }

  const pdfRes = await fetchImpl(`${baseUrl(options)}/?m=exam&sm=slip-exam-usas`, {
    method: 'POST',
    headers: {
      Cookie: cookie,
      'Content-Type': 'application/x-www-form-urlencoded',
      Referer: idPageUrl,
    },
    body: new URLSearchParams({ btnCetak: 'Cetak Slip Keputusan Peperiksaan', token }).toString(),
    redirect: 'manual',
    signal: AbortSignal.timeout(options.pdfTimeoutMs ?? 240_000),
  })
  if (!pdfRes.ok) throw new Error(`VC slip PDF answered HTTP ${pdfRes.status}`)
  const type = pdfRes.headers.get('content-type') || ''
  if (!type.includes('pdf')) {
    options.onDiag?.(`not-pdf:${type.split(';')[0].trim() || 'empty'}`)
    return null
  }
  const declaredLen = Number(pdfRes.headers.get('content-length') || 0)
  if (declaredLen > MAX_SLIP_PDF_BYTES) {
    options.onDiag?.(`pdf-too-large:${declaredLen}`)
    return null
  }
  const buffer = Buffer.from(await pdfRes.arrayBuffer())
  if (buffer.length > MAX_SLIP_PDF_BYTES) {
    options.onDiag?.(`pdf-too-large:${buffer.length}`)
    return null
  }
  const pdfOffset = buffer.indexOf(Buffer.from('%PDF-'))
  if (pdfOffset === -1 || pdfOffset > 4096) {
    options.onDiag?.(`bad-pdf-magic:len=${buffer.length}`)
    return null
  }
  return extractPdfTextWithUnpdf(pdfOffset === 0 ? buffer : buffer.subarray(pdfOffset))
}

export function parseVcSlipScores(text: string, slip: ExamSlipSummary): VcSlipResult | null {
  if (!text) return null
  const scores = parseGpaCgpaFromSlipText(text)
  if (scores.gpa === null || scores.cgpa === null) return null
  return {
    semesterLabel: formatAcademicSemesterLabel(slip.academicSession, slip.semesterNumber),
    academicSession: slip.academicSession,
    semesterNumber: slip.semesterNumber,
    gpa: scores.gpa,
    cgpa: scores.cgpa,
  }
}

export async function fetchVcSlipResult(cookie: string, slip: ExamSlipSummary, options: VcSlipOptions = {}): Promise<VcSlipResult | null> {
  const text = await fetchVcSlipPdfText(cookie, slip.printId, options)
  if (!text) return null
  const parsed = parseVcSlipScores(text, slip)
  if (!parsed) {
    const flags = [
      /cgpa|c\.g\.p\.a/i.test(text) ? 'CGPA' : '',
      /\bgpa\b|g\.p\.a/i.test(text) ? 'GPA' : '',
      /pngk|p\.n\.g\.k/i.test(text) ? 'PNGK' : '',
      /pngs|p\.n\.g\.s/i.test(text) ? 'PNGS' : '',
      /\bpng\b|p\.n\.g/i.test(text) ? 'PNG' : '',
      /purata\s+nilai\s+gred/i.test(text) ? 'PURATA_NILAI_GRED' : '',
      /himpun|kumulatif|keseluruhan/i.test(text) ? 'CUMULATIVE_WORD' : '',
    ].filter(Boolean).join(',')
    options.onDiag?.(`unpdf-no-score-match:len=${text.length}:labels=${flags || 'none'}`)
  }
  return parsed
}
