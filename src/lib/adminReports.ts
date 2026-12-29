export interface PlacementExportRow {
  studentName: string
  matrixNo: string
  course: string
  cgpa: string
  companyName: string
  supervisorName: string
  status: string
  startDate: string
  endDate: string
}

const escapeCsvCell = (value: unknown): string => {
  const text = String(value ?? '')
  // Guard against spreadsheet formula injection (CWE-1236)
  const safeText = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safeText.replace(/"/g, '""')}"`
}

// Includes a UTF-8 BOM so Excel reads the file correctly.
export function buildPlacementsCsv(rows: PlacementExportRow[]): string {
  const headers = [
    'Student Name',
    'Matrix Number',
    'Course',
    'CGPA',
    'Company',
    'Academic Supervisor',
    'Status',
    'Start Date',
    'End Date',
  ]
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) =>
      [
        row.studentName,
        row.matrixNo,
        row.course,
        row.cgpa,
        row.companyName,
        row.supervisorName,
        row.status,
        row.startDate,
        row.endDate,
      ]
        .map(escapeCsvCell)
        .join(','),
    ),
  ]
  return `\uFEFF${lines.join('\r\n')}`
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export interface BulkStudentImportRow {
  name: string
  email: string
  matrixNo: string
  course: string
  cgpa?: string
}

// Header order: name,email,matrix_no,course,cgpa
export function parseStudentImportCsv(csvText: string): {
  validRows: BulkStudentImportRow[]
  errors: string[]
} {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (lines.length < 2) {
    return { validRows: [], errors: ['CSV file must contain a header row and at least one student row.'] }
  }

  const validRows: BulkStudentImportRow[] = []
  const errors: string[] = []

  for (let index = 1; index < lines.length; index++) {
    const columns = lines[index].split(',').map((cell) => cell.trim().replace(/^"|"$/g, ''))
    const [name, email, matrixNo, course, cgpa] = columns
    if (!name || !email || !matrixNo || !course) {
      errors.push(`Row ${index + 1}: missing required fields (name, email, matrix_no, course).`)
      continue
    }
    validRows.push({ name, email, matrixNo: matrixNo.toUpperCase(), course, cgpa })
  }

  return { validRows, errors }
}
