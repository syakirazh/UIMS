// Parses USAS Virtual Campus exam slip pages server-side. Keeps only academic fields
// (name, matrix, programme, session, semester, GPA, CGPA); never IC, address, phone or password.

export interface ExamSlipSummary {
  academicSession: string
  semesterNumber: number
  printId: string
}

export interface ParsedExamSlipList {
  fullName: string | null
  matrixNo: string | null
  programme: string | null
  slips: ExamSlipSummary[]
}

export interface ParsedSlipScores {
  gpa: number | null
  cgpa: number | null
}

function stripTagsAndEntities(rawHtml: string): string {
  return rawHtml
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractProfileRowValue(html: string, labelPattern: RegExp): string | null {
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi
  let rowMatch: RegExpExecArray | null

  while ((rowMatch = rowRegex.exec(html)) !== null) {
    const cells = [...rowMatch[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) =>
      stripTagsAndEntities(m[1]),
    )
    if (cells.length >= 2 && labelPattern.test(cells[0])) {
      return cells[1] || null
    }
  }
  return null
}

// Parses the check-slip-exam listing into student identity and each semester's print link.
export function parseExamSlipListHtml(html: string): ParsedExamSlipList {
  const fullName = extractProfileRowValue(html, /^nama$/i)
  const rawMatrix = extractProfileRowValue(html, /^no\.?\s*matrik$/i)
  const matrixNo = rawMatrix ? rawMatrix.trim().toUpperCase() : null
  const programme = extractProfileRowValue(html, /^program$/i)

  const slips: ExamSlipSummary[] = []
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi
  let rowMatch: RegExpExecArray | null

  while ((rowMatch = rowRegex.exec(html)) !== null) {
    const rowHtml = rowMatch[1]
    const printMatch = rowHtml.match(/idprint=(\d+)/i)
    if (!printMatch) continue

    const cells = [...rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) =>
      stripTagsAndEntities(m[1]),
    )
    // Expected columns: [BIL, SESI AKADEMIK, SEMESTER, Cetak link]
    if (cells.length < 3) continue

    const academicSession = cells[1]
    const semesterNumber = Number.parseInt(cells[2], 10)
    if (!academicSession || Number.isNaN(semesterNumber)) continue

    slips.push({
      academicSession,
      semesterNumber,
      printId: printMatch[1],
    })
  }

  return { fullName, matrixNo, programme, slips }
}

function parseValidScore(rawValue?: string): number | null {
  if (!rawValue) return null
  const parsed = Number.parseFloat(rawValue)
  if (Number.isNaN(parsed) || parsed < 0 || parsed > 4) return null
  return Math.round(parsed * 100) / 100
}

// Extracts GPA (PNG) and CGPA (PNGK) from a slip's plain text, whether HTML-stripped or from the PDF.
export function parseGpaCgpaFromSlipText(text: string): ParsedSlipScores {
  const normalized = text.replace(/\s+/g, ' ')

  // 1) Explicit English/Malay labels
  const cgpaMatch =
    normalized.match(/(?:\bC\.?\s*G\.?\s*P\.?\s*A\.?|\bP\.?\s*N\.?\s*G\.?\s*K\.?|\bP\.?\s*M\.?\s*G\.?\s*K\.?|Purata\s+Nilai\s+Gred\s*(?:\(\s*)?(?:Kumulatif|Keseluruhan|Himpunan|Terkumpul|Timbunan|CGPA)(?:\s*\))?|Cumulative\s+Grade\s+Point\s+Average)\s*[:=\-]?\s*(\d\.\d{1,2})\b/i)
  const gpaMatch =
    normalized.match(/(?:(?<!C\.?)\bG\.?\s*P\.?\s*A\.?|\bP\.?\s*N\.?\s*G\.?\s*S?\.?(?!\s*K)|\bP\.?\s*M\.?\s*G\.?(?!\s*K)|Purata\s+Nilai\s+Gred\s*(?:\(\s*)?(?:Semester|Semasa|GPA)?(?:\s*\))?|Grade\s+Point\s+Average)\s*[:=\-]?\s*(\d\.\d{1,2})\b/i)

  let gpa = parseValidScore(gpaMatch?.[1])
  let cgpa = parseValidScore(cgpaMatch?.[1])

  // 2) Table layout fallback: USAS exam slips print "PURATA NILAI GRED" followed by semester GPA & cumulative CGPA
  if (gpa === null || cgpa === null) {
    const idx = normalized.search(/purata\s+nilai\s+gred/i)
    if (idx !== -1) {
      const tail = normalized.slice(idx, idx + 400)
      const scores = [...tail.matchAll(/\b([0-3]\.\d{2}|4\.00)\b/g)]
        .map((m) => parseValidScore(m[1]))
        .filter((v): v is number => v !== null)
      if (gpa === null && scores.length >= 1) gpa = scores[0]
      if (cgpa === null && scores.length >= 2) cgpa = scores[1]
    }
  }

  return { gpa, cgpa }
}

// ("SEMESTER II SESI 2025/2026", 4) -> "Sem 4 (2025/2026)"
export function formatAcademicSemesterLabel(academicSession: string, semesterNumber: number): string {
  const yearMatch = academicSession.match(/(\d{4}\/\d{4})/)
  return yearMatch ? `Sem ${semesterNumber} (${yearMatch[1]})` : `Sem ${semesterNumber} (${academicSession})`
}

// Dummy student HTML fixture for CI and local tests.
export const SAMPLE_EXAM_SLIP_LIST_FIXTURE = `
<table>
  <tr><td><strong>Nama</strong></td><td>AISYAH BINTI KARIM</td></tr>
  <tr><td><strong>No Matrik</strong></td><td>I21200001</td></tr>
  <tr><td><strong>Program</strong></td><td>IJAZAH SARJANA MUDA SAINS KOMPUTER (KEPUJIAN)</td></tr>
</table>
<table>
  <tr><th>BIL</th><th>SESI AKADEMIK</th><th>SEMESTER</th><th></th></tr>
  <tr><td>1.</td><td>SEMESTER I SESI 2024/2025</td><td>1</td><td><a href="?m=exam&amp;sm=check-slip-exam&idprint=100001">Cetak</a></td></tr>
  <tr><td>2.</td><td>SEMESTER II SESI 2024/2025</td><td>2</td><td><a href="?m=exam&amp;sm=check-slip-exam&idprint=100002">Cetak</a></td></tr>
  <tr><td>3.</td><td>SEMESTER I SESI 2025/2026</td><td>3</td><td><a href="?m=exam&amp;sm=check-slip-exam&idprint=100003">Cetak</a></td></tr>
</table>
`
