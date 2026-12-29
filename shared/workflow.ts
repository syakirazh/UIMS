// Small workflow rules shared by the website and the server
import { APPLICATION_STATUS, INTERNSHIP_STATUS, RESUME_STATUS } from './constants'
import type { Application, Internship, ResumeInfo, Student } from './types'

export function uid(prefix = 'id'): string {
  const random = Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => n.toString(16).padStart(2, '0')).join('')
  return `${prefix}${random}`
}

const COMMON_PASSWORDS = new Set([
  'password', 'password1', 'password12', 'password123', 'passw0rd', 'p@ssw0rd', '12345678', '123456789', '1234567890', '87654321',
  'qwertyui', 'qwerty12', 'qwerty123', 'qwertyuiop', 'abc12345', 'abcd1234', '1q2w3e4r', 'iloveyou', 'sunshine', 'football',
  'welcome1', 'welcome123', 'admin123', 'admin1234', 'student123', 'internship', 'usas1234', 'usas2026', 'malaysia',
])

export function passwordProblem(password: string, username = '', idNumber = ''): string {
  if (password.length < 8) return 'At least 8 characters'
  const plain = password.toLowerCase()
  const id = String(idNumber ?? '').trim().toLowerCase()
  if (id && plain.includes(id)) return "Don't use your matrix or staff number in your password"
  const isEasy = COMMON_PASSWORDS.has(plain) || new Set(plain).size < 4 || plain === username.trim().toLowerCase()
  return isEasy ? 'Too easy to guess. Choose another one' : ''
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function formatDate(iso?: string | null): string {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

export const isOpenApplication = (a: Pick<Application, 'status'>): boolean =>
  a.status === APPLICATION_STATUS.APPLIED || a.status === APPLICATION_STATUS.UNDER_REVIEW

export const isActiveInternship = (i: Pick<Internship, 'status'>): boolean =>
  i.status === INTERNSHIP_STATUS.PENDING || i.status === INTERNSHIP_STATUS.ONGOING

export const isCancelled = (i: Pick<Internship, 'status'>): boolean => i.status === INTERNSHIP_STATUS.TERMINATED

export const canEvaluate = (i: Pick<Internship, 'status'>): boolean =>
  i.status === INTERNSHIP_STATUS.ONGOING || i.status === INTERNSHIP_STATUS.COMPLETED

export function primaryInternship<T extends Record<string, any>>(internships: T[]): T | null {
  return (
    internships.find((i) => isActiveInternship(i as any)) ||
    internships
      .filter((i) => !isCancelled(i as any))
      .sort((a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime())[0] ||
    null
  )
}

export function isValidCgpa(value: unknown): boolean {
  const text = String(value ?? '').trim()
  return text === '' || (Number(text) >= 0 && Number(text) <= 4)
}

export const isStudentEmail = (email: string): boolean => /^[^\s@]+@student\.usas\.edu\.my$/i.test(email.trim())
export const isMatrixNo = (text: unknown): boolean => /^[ID]\d{8}$/i.test(String(text ?? '').trim())
export const MATRIX_NO_HINT = 'I or D and 8 digits, e.g. I23200001'
export const isStaffNo = (text: unknown): boolean => /^\d{4}$/.test(String(text ?? '').trim())
export const STAFF_NO_HINT = '4 digits, e.g. 0001'

type ResumeWithVersion = ResumeInfo & { approved_version?: ResumeInfo | null }

export const approvedResume = (resume?: ResumeWithVersion | null): ResumeInfo | null =>
  (resume?.status === RESUME_STATUS.APPROVED ? resume : resume?.approved_version) || null

export const hasApprovedResume = (student?: Pick<Student, 'resume'> | null): boolean =>
  !!approvedResume(student?.resume as ResumeWithVersion | null)

export const applyProblem = (student?: Pick<Student, 'resume' | 'supervisor_id'> | null): string | null => {
  if (!hasApprovedResume(student)) return 'Your resume must be approved before you can apply.'
  if (!student?.supervisor_id) return 'You need an academic supervisor before you can apply. An administrator will assign one.'
  return null
}

export const readyToApply = (student?: Pick<Student, 'resume' | 'supervisor_id'> | null): boolean => !applyProblem(student)

export const needsResume = (student?: Pick<Student, 'resume'> | null): boolean =>
  !hasApprovedResume(student) && student?.resume?.status !== RESUME_STATUS.SUBMITTED

export const MAX_RESUME_BYTES = 1024 * 1024
