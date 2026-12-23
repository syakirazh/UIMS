// Small workflow rules shared by the website and the server
import { APPLICATION_STATUS, INTERNSHIP_STATUS, RESUME_STATUS } from './constants.js'

// Unique id for a new record. Saved data outlives the page, so a simple counter would repeat.
export function uid(prefix = 'id') {
  const random = Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => n.toString(16).padStart(2, '0')).join('')
  return `${prefix}${random}`
}

const COMMON_PASSWORDS = new Set([
  'password', 'password1', 'password12', 'password123', 'passw0rd', 'p@ssw0rd', '12345678', '123456789', '1234567890', '87654321',
  'qwertyui', 'qwerty12', 'qwerty123', 'qwertyuiop', 'abc12345', 'abcd1234', '1q2w3e4r', 'iloveyou', 'sunshine', 'football',
  'welcome1', 'welcome123', 'admin123', 'admin1234', 'student123', 'internship', 'usas1234', 'usas2026', 'malaysia',
])

// What is wrong with a new password, or an empty text when it is fine.
// `idNumber` is the person's matrix or staff number: others know it, so it can't be part of the password.
export function passwordProblem(password, username = '', idNumber = '') {
  if (password.length < 8) return 'At least 8 characters'
  const plain = password.toLowerCase()
  const id = String(idNumber ?? '').trim().toLowerCase()
  if (id && plain.includes(id)) return 'Don\'t use your matrix or staff number in your password'
  const isEasy = COMMON_PASSWORDS.has(plain) || new Set(plain).size < 4 || plain === username.trim().toLowerCase()
  return isEasy ? 'Too easy to guess. Choose another one' : ''
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  // 'YYYY-MM-DD' is read as midnight UTC, so the local day would be the day before west of UTC
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

// ---- Workflow rules ------------------------------------------------------
export const isOpenApplication = (a) =>
  a.status === APPLICATION_STATUS.APPLIED || a.status === APPLICATION_STATUS.UNDER_REVIEW

// An active internship holds a company slot and blocks any other placement
export const isActiveInternship = (i) =>
  i.status === INTERNSHIP_STATUS.PENDING || i.status === INTERNSHIP_STATUS.ONGOING

// Shown as "Cancelled": the placement was made by mistake, or the student left
export const isCancelled = (i) => i.status === INTERNSHIP_STATUS.TERMINATED

// Evaluations are possible once the internship has started
export const canEvaluate = (i) =>
  i.status === INTERNSHIP_STATUS.ONGOING || i.status === INTERNSHIP_STATUS.COMPLETED

// The internship to show for a student: the active one, otherwise the latest completed one
export function primaryInternship(internships) {
  return internships.find(isActiveInternship) ||
    internships.filter((i) => !isCancelled(i)).sort((a, b) => new Date(b.start_date) - new Date(a.start_date))[0] || null
}

// CGPA is optional, but must be a number from 0 to 4 when given
export function isValidCgpa(value) {
  const text = String(value ?? '').trim()
  return text === '' || (Number(text) >= 0 && Number(text) <= 4)
}

// Self-registration is for USAS students only
export const isStudentEmail = (email) => /^[^\s@]+@student\.usas\.edu\.my$/i.test(email.trim())
// USAS matrix numbers: I or D, then 8 digits, e.g. I23200001
export const isMatrixNo = (text) => /^[ID]\d{8}$/i.test(String(text ?? '').trim())
export const MATRIX_NO_HINT = 'I or D and 8 digits, e.g. I23200001'
// Lecturers' staff numbers: 4 digits, e.g. 0001
export const isStaffNo = (text) => /^\d{4}$/.test(String(text ?? '').trim())
export const STAFF_NO_HINT = '4 digits, e.g. 0001'

// The approved file: the resume itself, or the one kept while a replacement is being checked
export const approvedResume = (resume) =>
  (resume?.status === RESUME_STATUS.APPROVED ? resume : resume?.approved_version) || null

export const hasApprovedResume = (student) => !!approvedResume(student?.resume)

// Before applying, a student needs a resume approved by an administrator and an academic supervisor.
// Gives what is still missing, or null when they can apply.
export const applyProblem = (student) => {
  if (!hasApprovedResume(student)) return 'Your resume must be approved before you can apply.'
  if (!student?.supervisor_id) return 'You need an academic supervisor before you can apply. An administrator will assign one.'
  return null
}
export const readyToApply = (student) => !applyProblem(student)

// The student has to upload a (new) resume before anything else can happen
export const needsResume = (student) =>
  !hasApprovedResume(student) && student?.resume?.status !== RESUME_STATUS.SUBMITTED

export const MAX_RESUME_BYTES = 1024 * 1024
