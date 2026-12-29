// Who may do what for direct API requests; the browser checks forms, but clients can skip them.
// Each entry gives arguments for the shared rule of the same name, or refuses.
import { COURSES, DEPARTMENTS, ROLES } from '../shared/constants.js'
import { isMatrixNo, isStaffNo, isValidCgpa, MATRIX_NO_HINT, passwordProblem, STAFF_NO_HINT } from '../shared/workflow.js'
import { isVcManagedPassword } from './passwords.js'

export class Refused extends Error {
  field?: string
  status: number
  constructor(message: string, field?: string, status = 200) {
    super(message)
    this.field = field
    this.status = status
  }
}

const { STUDENT, STAFF, ADMIN } = ROLES
const NOT_ALLOWED = 'You are not allowed to do this.'
const refuse = (message: string, field?: string): never => { throw new Refused(message, field) }

interface TextOptions {
  field?: string
  max?: number
  min?: number
  required?: boolean
  message?: string
}

function text(value: unknown, { field, max = 200, min = 0, required = min > 0, message }: TextOptions = {}): string {
  const clean = String(typeof value === 'number' ? value : value ?? '')
  if (typeof value === 'object' && value !== null) refuse('This value is not valid.', field)
  // PostgreSQL can't store this character
  const trimmed = clean.replaceAll('\u0000', '').trim()
  if (required && !trimmed) refuse(message || 'Required', field)
  if (trimmed.length < min) refuse(message || `At least ${min} characters`, field)
  if (trimmed.length > max) refuse(`At most ${max} characters`, field)
  return trimmed
}

const list = (value: unknown, field?: string, max = 30): string[] => {
  if (!Array.isArray(value)) refuse('This value is not valid.', field)
  const arr = value as unknown[]
  if (arr.length > max) refuse(`At most ${max} items`, field)
  return arr.map((item: unknown) => text(item, { field })).filter(Boolean)
}

const object = (value: unknown): Record<string, any> =>
  (value && typeof value === 'object' && !Array.isArray(value) ? value : refuse('This request is not valid.')) as Record<string, any>

const choice = (value: any, options: string[], field?: string): string =>
  (options.includes(value) ? value : refuse('Choose one from the list', field))

const wholeNumber = (value: unknown, { field, min = 0, max = 1_000_000 }: { field?: string; min?: number; max?: number }): number => {
  const number = String(value ?? '').trim() === '' ? NaN : Number(value)
  if (!Number.isInteger(number) || number < min || number > max) refuse(`Whole number, ${min} or more`, field)
  return number
}

const stars = (value: unknown): number => (Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 5 ? (value as number) : refuse('Give 1 to 5 stars.'))

const date = (value: unknown): string => {
  if (value === '' || value === undefined || value === null) return ''
  const valid = typeof value === 'string' && /^20\d\d-\d\d-\d\d$/.test(value) && !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().startsWith(value)
  return valid ? (value as string) : refuse('This date is not valid.')
}

const email = (value: unknown): string => {
  const clean = text(value, { field: 'email', required: true })
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) ? clean : refuse('Valid email required', 'email')
}

// Not trimmed: a space can be part of a password
const password = (value: unknown, username: unknown, field = 'password', idNumber = ''): string => {
  const problem = passwordProblem(typeof value === 'string' ? value : '', String(username ?? ''), idNumber)
  if (problem) refuse(problem, field)
  if ((value as string).length > 100) refuse('At most 100 characters', field)
  return value as string
}

const cgpa = (value: unknown): string => (isValidCgpa(value) ? String(value ?? '').trim() : refuse('Enter a number from 0 to 4', 'cgpa'))

// Students and lecturers get their matrix or staff number as username in the rules, so none is asked for
const numberedAccountForm = (form: Record<string, any>) => {
  const { username, ...account } = accountForm({ ...form, username: '-' })
  return account
}

const accountForm = (form: Record<string, any>) => ({
  name: text(form.name, { field: 'name', required: true, max: 100 }),
  username: text(form.username, { field: 'username', required: true, max: 50 }),
  email: email(form.email),
})

const matrixNo = (value: unknown): string => {
  const clean = text(value, { field: 'matrix_no', required: true, max: 30 })
  return isMatrixNo(clean) ? clean : refuse(MATRIX_NO_HINT, 'matrix_no')
}

const studentForm = (form: Record<string, any>) => ({
  matrix_no: matrixNo(form.matrix_no),
  course: choice(form.course, COURSES, 'course'),
  cgpa: cgpa(form.cgpa),
})

const staffNo = (value: unknown): string => {
  const clean = text(value, { field: 'staff_no', required: true, max: 10 })
  return isStaffNo(clean) ? clean : refuse(STAFF_NO_HINT, 'staff_no')
}

const staffForm = (form: Record<string, any>) => ({
  staff_no: staffNo(form.staff_no),
  department: choice(form.department, DEPARTMENTS, 'department'),
  title: text(form.title, { field: 'title', max: 100 }),
})

const safeWebsite = (value: unknown): string => {
  const clean = text(value, { field: 'website' })
  if (!clean) return ''
  try {
    const parsed = new URL(clean)
    if (parsed.protocol !== 'https:') return refuse('Website must start with https://', 'website')
    return clean
  } catch {
    return refuse('Enter a valid website URL (https://...)', 'website')
  }
}

const companyForm = (form: Record<string, any>, isNew: boolean) => {
  const amount = (field: string) => (String(form[field] ?? '').trim() === '' ? '' : wholeNumber(form[field], { field }))
  const clean = {
    company_name: text(form.company_name, { field: 'company_name', required: true }),
    field_of_work: text(form.field_of_work, { field: 'field_of_work', required: true }),
    address: text(form.address, { field: 'address' }),
    contact_person: text(form.contact_person, { field: 'contact_person' }),
    email: email(form.email),
    website: safeWebsite(form.website),
    size: text(form.size, { field: 'size' }),
    openings: wholeNumber(form.openings, { field: 'openings', min: isNew ? 1 : 0, max: 10_000 }), // 0 stops new placements
    description: text(form.description, { field: 'description', max: 5000 }),
    salary_min: amount('salary_min'),
    salary_max: amount('salary_max'),
    skills: list(form.skills, 'skills'),
    criteria: list(form.criteria, 'criteria'),
  }
  if (clean.salary_max && Number(clean.salary_max) < Number(clean.salary_min)) refuse('Must not be below the minimum', 'salary_max')
  return clean
}

const byId = (records: any[], key: string, id: any, message: string): any =>
  records.find((r) => r[key] === id) || refuse(message)

const studentOf = (data: any, id: any) => byId(data.students, 'student_id', id, 'This student no longer exists.')
const companyOf = (data: any, id: any) => byId(data.companies, 'company_id', id, 'This company no longer exists.')
const staffOf = (data: any, id: any) => byId(data.staff, 'staff_id', id, 'This staff member no longer exists.')

// Administrators manage student and staff accounts, not each other's
const managedUser = (data: any, id: any) => {
  const user = byId(data.users, 'user_id', id, 'This account no longer exists.')
  return user.role === ADMIN ? refuse(NOT_ALLOWED) : user
}

const ownInternship = (data: any, me: any, id: any) => {
  const internship = byId(data.internships, 'internship_id', id, 'This internship no longer exists.')
  return internship.supervisor_id === me.staff_id ? id : refuse('Only the supervisor of this internship can do this.')
}

// `me` is the student, staff or administrator record of the signed-in user
const ACTIONS: Record<string, { by: string[]; args: (args: any[], ctx: { data: any; user: any; me: any }) => any[] }> = {
  markNotificationsRead: { by: [STUDENT, STAFF, ADMIN], args: ([ids], { data, user }) => {
    const own = new Set(data.notifications.filter((n) => n.user_id === user.user_id).map((n) => n.notification_id))
    return [(Array.isArray(ids) ? ids : []).filter((id) => own.has(id))]
  } },
  changePassword: { by: [STUDENT, STAFF, ADMIN], args: ([current, next], { user, me }) => {
    if (user.role === STUDENT && !user.is_demo && isVcManagedPassword(user.password)) refuse('Your password is managed by Virtual Campus.', 'next')
    return [
      text(current, { field: 'current', max: 100 }) ? current : refuse('That is not your current password', 'current'),
      password(next, user.username, 'next', me?.matrix_no ?? me?.staff_no),
    ]
  } },

  // Students act for themselves, whatever student the request names
  applyToCompany: { by: [STUDENT], args: ([, companyId, motivation], { data, me }) => [
    me.student_id, companyOf(data, companyId).company_id,
    text(motivation, { min: 20, max: 3000, message: 'Please write at least 20 characters so your supervisor understands your interest.' }),
  ] },
  withdrawApplication: { by: [STUDENT], args: ([id], { data, me }) => (
    data.applications.some((a) => a.application_id === id && a.student_id === me.student_id) ? [id] : refuse(NOT_ALLOWED)
  ) },
  saveReview: { by: [STUDENT], args: ([id, rating, comment]) => [
    id, stars(rating), text(comment, { min: 10, max: 2000, message: 'Please write a few words about your experience.' }),
  ] },
  cancelResumeUpdate: { by: [STUDENT], args: (_, { me }) => [me.student_id] },
  updateStudentProfile: { by: [STUDENT], args: ([, patch], { me, user }) => {
    const form = object(patch)
    const grade = cgpa(form.cgpa)
    return [me.student_id, {
      phone: text(form.phone, { max: 30 }),
      // Real students get CGPA from Virtual Campus exam slips; demo mode keeps manual editing
      cgpa: user.is_demo ? (grade ? Number(grade) : null) : (me.cgpa ?? null),
      bio: text(form.bio, { max: 1000 }), skills: list(form.skills),
    }]
  } },
  acceptPdpaNotice: { by: [STUDENT], args: () => [] },
  submitLogbook: { by: [STUDENT], args: ([internshipId, value], { data, me }) => {
    const form = object(value)
    const intn = byId(data.internships, 'internship_id', internshipId, 'This internship no longer exists.')
    if (intn.student_id !== me.student_id) refuse(NOT_ALLOWED)
    const hours = Number(form.hoursLogged)
    if (!Number.isFinite(hours) || hours < 0 || hours > 80) refuse('Enter hours between 0 and 80', 'hoursLogged')
    return [intn.internship_id, {
      weekNumber: wholeNumber(form.weekNumber, { field: 'weekNumber', min: 1, max: 52 }),
      hoursLogged: Math.round(hours * 10) / 10,
      summary: text(form.summary, { field: 'summary', min: 10, max: 2000, message: 'Please write at least 10 characters.' }),
    }]
  } },

  // Staff act for themselves too. The shared rules check that the student is theirs.
  markUnderReview: { by: [STAFF], args: ([id], { me }) => [id, me.staff_id] },
  rejectApplication: { by: [STAFF], args: ([id, , note], { me }) => [id, me.staff_id, text(note, { max: 2000 })] },
  assignToCompany: { by: [STAFF], args: ([id, value], { me }) => {
    const form = object(value)
    return [id, { staffId: me.staff_id, startDate: date(form.startDate), endDate: date(form.endDate), note: text(form.note, { max: 2000 }) }]
  } },
  startInternship: { by: [STAFF], args: ([id], { data, me }) => [ownInternship(data, me, id)] },
  completeInternship: { by: [STAFF], args: ([id], { data, me }) => [ownInternship(data, me, id)] },
  cancelPlacement: { by: [STAFF], args: ([id, reason], { data, me }) => [ownInternship(data, me, id), text(reason, { max: 2000 })] },
  saveEvaluation: { by: [STAFF], args: ([id, value]) => {
    const form = object(value)
    return [id, {
      company_performance_rating: stars(form.company_performance_rating), professional_score: stars(form.professional_score),
      suitability_note: text(form.suitability_note, { min: 10, max: 2000, message: 'Please add a short suitability note.' }),
    }]
  } },
  reviewLogbook: { by: [STAFF], args: ([id, value], { data, me }) => {
    const form = object(value)
    const entry = byId(data.weeklyLogbooks || [], 'logbook_id', id, 'This logbook entry no longer exists.')
    const intn = byId(data.internships, 'internship_id', entry.internship_id, 'This internship no longer exists.')
    if (intn.supervisor_id !== me.staff_id) refuse('Only the supervisor of this internship can review it.')
    return [entry.logbook_id, {
      decision: choice(form.decision, ['approved', 'needs_revision'], 'decision'),
      note: text(form.note, { field: 'note', max: 1000 }),
    }]
  } },
  saveIndustryEvaluation: { by: [STAFF], args: ([id, value], { data, me }) => {
    const form = object(value)
    const intn = byId(data.internships, 'internship_id', id, 'This internship no longer exists.')
    if (intn.supervisor_id !== me.staff_id) refuse('Only the supervisor of this internship can record this evaluation.')
    return [intn.internship_id, {
      supervisor_name: text(form.supervisor_name ?? form.supervisorName, { field: 'supervisorName', required: true, max: 120 }),
      supervisor_email: email(form.supervisor_email ?? form.supervisorEmail),
      technical_score: stars(Number(form.technical_score ?? form.technicalScore)),
      work_ethic_score: stars(Number(form.work_ethic_score ?? form.workEthicScore)),
      communication_score: stars(Number(form.communication_score ?? form.communicationScore)),
      feedback_note: text(form.feedback_note ?? form.feedbackNote, {
        field: 'feedbackNote', min: 10, max: 2000, message: 'Please write at least 10 characters.',
      }),
    }]
  } },
  // Staff may only take a free student, or let go of one of their own. Administrators may choose anyone.
  assignSupervisor: { by: [STAFF, ADMIN], args: ([studentId, staffId, from], { data, me, user }) => {
    studentOf(data, studentId)
    if (staffId) staffOf(data, staffId)
    const taking = staffId === me.staff_id && !from
    const leaving = !staffId && from === me.staff_id
    if (user.role === STAFF && !taking && !leaving) refuse(NOT_ALLOWED)
    return [studentId, staffId || null, from || null]
  } },

  saveCompany: { by: [ADMIN], args: ([form, id], { data }) => [
    companyForm(object(form), !id), id ? companyOf(data, id).company_id : undefined,
  ] },
  removeCompany: { by: [ADMIN], args: ([id], { data }) => [companyOf(data, id).company_id] },
  createStudentAccount: { by: [ADMIN], args: ([value], { data }) => {
    const form = object(value)
    const student = studentForm(form)
    return [{
      ...numberedAccountForm(form), ...student, password: password(form.password, student.matrix_no, 'password', student.matrix_no),
      supervisor_id: form.supervisor_id ? staffOf(data, form.supervisor_id).staff_id : '',
    }]
  } },
  createStaffAccount: { by: [ADMIN], args: ([value]) => {
    const form = object(value)
    const staff = staffForm(form)
    return [{ ...numberedAccountForm(form), ...staff, password: password(form.password, staff.staff_no, 'password', staff.staff_no) }]
  } },
  updateAccount: { by: [ADMIN], args: ([id, value], { data }) => {
    const form = object(value)
    const isStudent = managedUser(data, id).role === STUDENT
    const details = isStudent ? studentForm(form) : staffForm(form)
    return [id, {
      ...numberedAccountForm(form),
      password: form.password ? password(form.password, 'matrix_no' in details ? details.matrix_no : details.staff_no, 'password', 'matrix_no' in details ? details.matrix_no : details.staff_no) : '',
      // The rule reads both sets, and saves only the one that fits the account
      matrix_no: '', course: '', cgpa: '', staff_no: '', department: '', title: '',
      ...details,
    }]
  } },
  updateOwnDetails: { by: [ADMIN], args: ([value]) => [accountForm(object(value))] },
  removeAccount: { by: [ADMIN], args: ([id], { data }) => [managedUser(data, id).user_id] },
  reviewResume: { by: [ADMIN], args: ([studentId, reviewed, value], { data }) => {
    const decision = object(value)
    return [studentOf(data, studentId).student_id, { file_id: object(reviewed).file_id }, {
      approved: decision.approved === true, note: text(decision.note, { max: 2000 }),
    }]
  } },
}

export function checkRequest(name: string, args: unknown, { data, user }: { data: any; user: any }): any[] {
  const action = Object.hasOwn(ACTIONS, name) ? ACTIONS[name] : null
  if (!action) throw new Refused('This action does not exist.', undefined, 404)
  if (!action.by.includes(user.role)) throw new Refused(NOT_ALLOWED, undefined, 403)
  const me = [...data.students, ...data.staff, ...data.administrators].find((p) => p.user_id === user.user_id)
  return action.args(Array.isArray(args) ? args : [], { data, user, me })
}
