// Accounts marked is_demo let visitors try the published website. What they do must not count for real people.
const idsWhere = (list, key, keep) => new Set(list.filter(keep).map((r) => r[key]))

// The ids of the demo records in `data`
export function demoIds(data) {
  const users = idsWhere(data.users, 'user_id', (u) => u.is_demo)
  const ofUsers = (list, key) => idsWhere(list, key, (r) => users.has(r.user_id))
  const students = ofUsers(data.students, 'student_id')
  const admins = ofUsers(data.administrators, 'admin_id')
  return {
    users, students,
    staff: ofUsers(data.staff, 'staff_id'),
    internships: idsWhere(data.internships, 'internship_id', (i) => students.has(i.student_id)),
    companies: idsWhere(data.companies, 'company_id', (c) => admins.has(c.registered_by)),
  }
}

// The records that count for real people: without the demo people, what they did and their companies
export function withoutDemo(data) {
  if (!data.users.some((u) => u.is_demo)) return data
  const ids = demoIds(data)
  const real = (list, key, demo) => list.filter((r) => !demo.has(r[key]))
  return {
    ...data,
    users: real(data.users, 'user_id', ids.users),
    students: real(data.students, 'user_id', ids.users),
    staff: real(data.staff, 'user_id', ids.users),
    administrators: real(data.administrators, 'user_id', ids.users),
    companies: real(data.companies, 'company_id', ids.companies),
    applications: real(data.applications, 'student_id', ids.students),
    internships: real(data.internships, 'student_id', ids.students),
    studentReviews: real(data.studentReviews, 'internship_id', ids.internships),
    supervisorComments: real(data.supervisorComments, 'internship_id', ids.internships),
    notifications: real(data.notifications, 'user_id', ids.users),
  }
}

// ---- What a demo administrator may type ----------------------------------
// A number or email belongs to one account only, so the demo keeps away from those real people need
const isDemoMatrixNo = (text) => /^[ID]99\d{6}$/i.test(text.trim())
export const DEMO_MATRIX_NO_HINT = 'Demo students use I99 or D99, then 6 digits'
const isDemoStaffNo = (text) => /^9\d{3}$/.test(text.trim())
export const DEMO_STAFF_NO_HINT = 'Demo lecturers use 9, then 3 digits'
const isUsasEmail = (text) => /[@.]usas\.edu\.my$/i.test(text.trim())
export const DEMO_EMAIL_HINT = 'Not a USAS email: those are for real people. For example name@example.com'

// What is wrong with a new demo account's number or email, as { error, field }, or null
export function demoAccountProblem({ matrix_no, staff_no, email }) {
  if (matrix_no !== undefined && !isDemoMatrixNo(matrix_no)) return { error: DEMO_MATRIX_NO_HINT, field: 'matrix_no' }
  if (staff_no !== undefined && !isDemoStaffNo(staff_no)) return { error: DEMO_STAFF_NO_HINT, field: 'staff_no' }
  return isUsasEmail(email) ? { error: DEMO_EMAIL_HINT, field: 'email' } : null
}
