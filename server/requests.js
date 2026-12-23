// Who may do what, and whether what they sent makes sense.
// The browser checks forms too, but anyone can send a request without using our pages.
// Each entry gives the arguments for the shared rule of the same name, or refuses.
import { COURSES, DEPARTMENTS, ROLES } from '../shared/constants.js'
import { isMatrixNo, isStaffNo, isStudentEmail, isValidCgpa, MATRIX_NO_HINT, passwordProblem, STAFF_NO_HINT } from '../shared/workflow.js'

export class Refused extends Error {
  constructor(message, field, status = 200) {
    super(message)
    this.field = field
    this.status = status
  }
}

const { STUDENT, STAFF, ADMIN } = ROLES
const NOT_ALLOWED = 'You are not allowed to do this.'
const refuse = (message, field) => { throw new Refused(message, field) }

// ---- Values ----------------------------------------------------------------
function text(value, { field, max = 200, min = 0, required = min > 0, message } = {}) {
  const clean = String(typeof value === 'number' ? value : value ?? '')
  if (typeof value === 'object' && value !== null) refuse('This value is not valid.', field)
  // PostgreSQL can't store this character
  const trimmed = clean.replaceAll('\u0000', '').trim()
  if (required && !trimmed) refuse(message || 'Required', field)
  if (trimmed.length < min) refuse(message || `At least ${min} characters`, field)
  if (trimmed.length > max) refuse(`At most ${max} characters`, field)
  return trimmed
}

const list = (value, field, max = 30) => {
  if (!Array.isArray(value)) refuse('This value is not valid.', field)
  if (value.length > max) refuse(`At most ${max} items`, field)
  return value.map((item) => text(item, { field })).filter(Boolean)
}

const object = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : refuse('This request is not valid.'))

const choice = (value, options, field) => (options.includes(value) ? value : refuse('Choose one from the list', field))

const wholeNumber = (value, { field, min = 0, max = 1_000_000 }) => {
  const number = String(value ?? '').trim() === '' ? NaN : Number(value)
  if (!Number.isInteger(number) || number < min || number > max) refuse(`Whole number, ${min} or more`, field)
  return number
}

const stars = (value) => (Number.isInteger(value) && value >= 1 && value <= 5 ? value : refuse('Give 1 to 5 stars.'))

const date = (value) => {
  if (value === '' || value === undefined || value === null) return ''
  const valid = typeof value === 'string' && /^20\d\d-\d\d-\d\d$/.test(value) && !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().startsWith(value)
  return valid ? value : refuse('This date is not valid.')
}

const email = (value) => {
  const clean = text(value, { field: 'email', required: true })
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) ? clean : refuse('Valid email required', 'email')
}

// Not trimmed: a space can be part of a password
const password = (value, username, field = 'password', idNumber = '') => {
  const problem = passwordProblem(typeof value === 'string' ? value : '', String(username ?? ''), idNumber)
  if (problem) refuse(problem, field)
  if (value.length > 100) refuse('At most 100 characters', field)
  return value
}

const cgpa = (value) => (isValidCgpa(value) ? String(value ?? '').trim() : refuse('Enter a number from 0 to 4', 'cgpa'))

// ---- Forms -----------------------------------------------------------------
// Students and lecturers get their matrix or staff number as username in the rules, so none is asked for
const numberedAccountForm = (form) => {
  const { username, ...account } = accountForm({ ...form, username: '-' })
  return account
}

const accountForm = (form) => ({
  name: text(form.name, { field: 'name', required: true, max: 100 }),
  username: text(form.username, { field: 'username', required: true, max: 50 }),
  email: email(form.email),
})

const matrixNo = (value) => {
  const clean = text(value, { field: 'matrix_no', required: true, max: 30 })
  return isMatrixNo(clean) ? clean : refuse(MATRIX_NO_HINT, 'matrix_no')
}

const studentForm = (form) => ({
  matrix_no: matrixNo(form.matrix_no),
  course: choice(form.course, COURSES, 'course'),
  cgpa: cgpa(form.cgpa),
})

const staffNo = (value) => {
  const clean = text(value, { field: 'staff_no', required: true, max: 10 })
  return isStaffNo(clean) ? clean : refuse(STAFF_NO_HINT, 'staff_no')
}

const staffForm = (form) => ({
  staff_no: staffNo(form.staff_no),
  department: choice(form.department, DEPARTMENTS, 'department'),
  title: text(form.title, { field: 'title', max: 100 }),
})

// The only form sent without signing in
export function registrationForm(value) {
  const form = object(value)
  const clean = { ...numberedAccountForm(form), ...studentForm(form), phone: text(form.phone, { field: 'phone', max: 30 }) }
  clean.password = password(form.password, clean.matrix_no, 'password', clean.matrix_no)
  if (!isStudentEmail(clean.email)) refuse('Use your USAS student email, ending in @student.usas.edu.my', 'email')
  return clean
}

const companyForm = (form, isNew) => {
  const amount = (field) => (String(form[field] ?? '').trim() === '' ? '' : wholeNumber(form[field], { field }))
  const clean = {
    company_name: text(form.company_name, { field: 'company_name', required: true }),
    field_of_work: text(form.field_of_work, { field: 'field_of_work', required: true }),
    address: text(form.address, { field: 'address' }),
    contact_person: text(form.contact_person, { field: 'contact_person' }),
    email: email(form.email),
    website: text(form.website, { field: 'website' }),
    size: text(form.size, { field: 'size' }),
    openings: wholeNumber(form.openings, { field: 'openings', min: isNew ? 1 : 0, max: 10_000 }), // 0 stops new placements
    description: text(form.description, { field: 'description', max: 5000 }),
    salary_min: amount('salary_min'),
    salary_max: amount('salary_max'),
    skills: list(form.skills, 'skills'),
    criteria: list(form.criteria, 'criteria'),
  }
  if (clean.salary_max && clean.salary_max < Number(clean.salary_min)) refuse('Must not be below the minimum', 'salary_max')
  return clean
}

// ---- Records people point to -----------------------------------------------
const byId = (records, key, id, message) => records.find((r) => r[key] === id) || refuse(message)

const studentOf = (data, id) => byId(data.students, 'student_id', id, 'This student no longer exists.')
const companyOf = (data, id) => byId(data.companies, 'company_id', id, 'This company no longer exists.')
const staffOf = (data, id) => byId(data.staff, 'staff_id', id, 'This staff member no longer exists.')

// Administrators manage student and staff accounts, not each other's
const managedUser = (data, id) => {
  const user = byId(data.users, 'user_id', id, 'This account no longer exists.')
  return user.role === ADMIN ? refuse(NOT_ALLOWED) : user
}

const ownInternship = (data, me, id) => {
  const internship = byId(data.internships, 'internship_id', id, 'This internship no longer exists.')
  return internship.supervisor_id === me.staff_id ? id : refuse('Only the supervisor of this internship can do this.')
}

// ---- Actions ---------------------------------------------------------------
// `me` is the student, staff or administrator record of the signed-in user
const ACTIONS = {
  markNotificationsRead: { by: [STUDENT, STAFF, ADMIN], args: ([ids], { data, user }) => {
    const own = new Set(data.notifications.filter((n) => n.user_id === user.user_id).map((n) => n.notification_id))
    return [(Array.isArray(ids) ? ids : []).filter((id) => own.has(id))]
  } },
  changePassword: { by: [STUDENT, STAFF, ADMIN], args: ([current, next], { user, me }) => [
    text(current, { field: 'current', max: 100 }) ? current : refuse('That is not your current password', 'current'),
    password(next, user.username, 'next', me?.matrix_no ?? me?.staff_no),
  ] },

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
  updateStudentProfile: { by: [STUDENT], args: ([, patch], { me }) => {
    const form = object(patch)
    const grade = cgpa(form.cgpa)
    return [me.student_id, {
      phone: text(form.phone, { max: 30 }), cgpa: grade ? Number(grade) : null,
      bio: text(form.bio, { max: 1000 }), skills: list(form.skills),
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
      password: form.password ? password(form.password, details.matrix_no ?? details.staff_no, 'password', details.matrix_no ?? details.staff_no) : '',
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

export function checkRequest(name, args, { data, user }) {
  const action = Object.hasOwn(ACTIONS, name) ? ACTIONS[name] : null
  if (!action) throw new Refused('This action does not exist.', undefined, 404)
  if (!action.by.includes(user.role)) throw new Refused(NOT_ALLOWED, undefined, 403)
  const me = [...data.students, ...data.staff, ...data.administrators].find((p) => p.user_id === user.user_id)
  return action.args(Array.isArray(args) ? args : [], { data, user, me })
}
